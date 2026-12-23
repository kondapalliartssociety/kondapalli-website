import { connection, NextResponse } from "next/server";
import { assertCustomerAuthConfigured } from "@/lib/customer-auth";
import {
  createOAuthValue,
  createPkceChallenge,
  GOOGLE_NONCE_COOKIE,
  GOOGLE_RETURN_TO_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_STATE_DURATION_SECONDS,
  GOOGLE_VERIFIER_COOKIE,
  getGoogleOAuthConfig,
} from "@/lib/google-oauth";
import { safeReturnTo } from "@/utils/safe-return-to";

const GOOGLE_COOKIE_PATH = "/api/customer/google";

function loginFailure(code: string): Response {
  return new Response(null, {
    status: 303,
    headers: { Location: `/login?error=${encodeURIComponent(code)}` },
  });
}

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    const config = getGoogleOAuthConfig();
    if (!config) return loginFailure("google_not_configured");
    assertCustomerAuthConfigured();

    const state = createOAuthValue();
    const nonce = createOAuthValue();
    const verifier = createOAuthValue();
    const requestUrl = new URL(request.url);
    const returnTo = safeReturnTo(requestUrl.searchParams.get("returnTo"));
    const authorizationUrl = new URL(
      "https://accounts.google.com/o/oauth2/v2/auth",
    );
    authorizationUrl.search = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      nonce,
      code_challenge: createPkceChallenge(verifier),
      code_challenge_method: "S256",
    }).toString();

    const response = NextResponse.redirect(authorizationUrl);
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: GOOGLE_COOKIE_PATH,
      maxAge: GOOGLE_STATE_DURATION_SECONDS,
    };
    response.cookies.set(GOOGLE_STATE_COOKIE, state, cookieOptions);
    response.cookies.set(GOOGLE_NONCE_COOKIE, nonce, cookieOptions);
    response.cookies.set(GOOGLE_VERIFIER_COOKIE, verifier, cookieOptions);
    response.cookies.set(GOOGLE_RETURN_TO_COOKIE, returnTo, cookieOptions);
    return response;
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error(`Starting Google sign-in failed (${errorType})`);
    return loginFailure("google_unavailable");
  }
}
