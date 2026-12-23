import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createRemoteJWKSet, type JWTPayload, jwtVerify } from "jose";

export const GOOGLE_STATE_COOKIE = "kondapalli_google_state";
export const GOOGLE_NONCE_COOKIE = "kondapalli_google_nonce";
export const GOOGLE_VERIFIER_COOKIE = "kondapalli_google_verifier";
export const GOOGLE_RETURN_TO_COOKIE = "kondapalli_google_return_to";
export const GOOGLE_STATE_DURATION_SECONDS = 10 * 60;

export type GoogleOAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

export type GoogleIdentity = {
  sub: string;
  email: string;
  name: string;
};

const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getGoogleOAuthConfig(): GoogleOAuthConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) return null;

  try {
    const redirect = new URL(redirectUri);
    const localHttp =
      process.env.NODE_ENV !== "production" &&
      redirect.protocol === "http:" &&
      ["localhost", "127.0.0.1", "::1"].includes(redirect.hostname);
    if (
      (redirect.protocol !== "https:" && !localHttp) ||
      redirect.pathname !== "/api/customer/google/callback" ||
      redirect.username ||
      redirect.password ||
      redirect.search ||
      redirect.hash
    ) {
      return null;
    }
  } catch {
    return null;
  }

  return { clientId, clientSecret, redirectUri };
}

export function createOAuthValue(): string {
  return randomBytes(32).toString("base64url");
}

export function createPkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function matchesOAuthValue(
  expected: string | undefined,
  actual: string | undefined,
): boolean {
  if (!expected || !actual) return false;
  const expectedBytes = Buffer.from(expected);
  const actualBytes = Buffer.from(actual);
  return (
    expectedBytes.length === actualBytes.length &&
    timingSafeEqual(expectedBytes, actualBytes)
  );
}

function isIdentity(
  payload: JWTPayload,
  expectedNonce: string,
): GoogleIdentity | null {
  const sub = payload.sub;
  const email = payload.email;
  const name = payload.name;
  const normalizedName =
    typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  if (
    typeof sub !== "string" ||
    typeof email !== "string" ||
    !EMAIL_PATTERN.test(email) ||
    payload.email_verified !== true ||
    normalizedName.length < 2 ||
    normalizedName.length > 120 ||
    normalizedName
      .split("")
      .some((character) => character.charCodeAt(0) < 32) ||
    !matchesOAuthValue(
      expectedNonce,
      typeof payload.nonce === "string" ? payload.nonce : undefined,
    )
  ) {
    return null;
  }
  return {
    sub,
    email: email.trim().toLowerCase(),
    name: normalizedName,
  };
}

export async function verifyGoogleIdToken(
  idToken: string,
  config: GoogleOAuthConfig,
  expectedNonce: string,
): Promise<GoogleIdentity | null> {
  const { payload } = await jwtVerify(idToken, googleKeys, {
    algorithms: ["RS256"],
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: config.clientId,
    clockTolerance: 5,
  });
  if (
    (payload.azp !== undefined && payload.azp !== config.clientId) ||
    (Array.isArray(payload.aud) &&
      payload.aud.length > 1 &&
      payload.azp !== config.clientId)
  ) {
    return null;
  }
  return isIdentity(payload, expectedNonce);
}

export async function exchangeGoogleCode(
  code: string,
  verifier: string,
  config: GoogleOAuthConfig,
): Promise<string> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });
  if (!response.ok) {
    throw new Error("Google authorization code exchange failed.");
  }

  const result: unknown = await response.json();
  if (
    typeof result !== "object" ||
    result === null ||
    !("id_token" in result) ||
    typeof result.id_token !== "string"
  ) {
    throw new Error("Google did not return an ID token.");
  }
  return result.id_token;
}
