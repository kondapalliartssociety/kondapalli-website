import { connection, type NextRequest, NextResponse } from "next/server";
import {
  assertCustomerAuthConfigured,
  CUSTOMER_SESSION_COOKIE,
  CUSTOMER_SESSION_DURATION_SECONDS,
  createCustomerSessionToken,
} from "@/lib/customer-auth";
import { signInWithGoogle } from "@/lib/google-customer";
import {
  exchangeGoogleCode,
  GOOGLE_NONCE_COOKIE,
  GOOGLE_RETURN_TO_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  getGoogleOAuthConfig,
  matchesOAuthValue,
  verifyGoogleIdToken,
} from "@/lib/google-oauth";
import { safeReturnTo } from "@/utils/safe-return-to";

const GOOGLE_COOKIE_PATH = "/api/customer/google";
const GOOGLE_COOKIES = [
  GOOGLE_STATE_COOKIE,
  GOOGLE_NONCE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  GOOGLE_RETURN_TO_COOKIE,
];

function clearOAuthCookies(response: NextResponse): void {
  for (const name of GOOGLE_COOKIES) {
    response.cookies.set(name, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: GOOGLE_COOKIE_PATH,
      maxAge: 0,
    });
  }
}

function redirectWithError(code: string, redirectUri?: string): NextResponse {
  const location = `/login?error=${encodeURIComponent(code)}`;
  const response = redirectUri
    ? NextResponse.redirect(new URL(location, redirectUri))
    : new NextResponse(null, {
        status: 303,
        headers: { Location: location },
      });
  clearOAuthCookies(response);
  return response;
}

export async function GET(request: NextRequest): Promise<Response> {
  await connection();
  const config = getGoogleOAuthConfig();
  if (!config) return redirectWithError("google_not_configured");

  try {
    assertCustomerAuthConfigured();
    const query = request.nextUrl.searchParams;
    if (query.has("error")) {
      return redirectWithError("google_cancelled", config.redirectUri);
    }
    const code = query.get("code");
    const state = query.get("state");
    const expectedState = request.cookies.get(GOOGLE_STATE_COOKIE)?.value;
    const nonce = request.cookies.get(GOOGLE_NONCE_COOKIE)?.value;
    const verifier = request.cookies.get(GOOGLE_VERIFIER_COOKIE)?.value;
    if (
      !code ||
      !matchesOAuthValue(expectedState, state ?? undefined) ||
      !nonce ||
      !verifier
    ) {
      return redirectWithError("google_invalid_response", config.redirectUri);
    }

    const idToken = await exchangeGoogleCode(code, verifier, config);
    const identity = await verifyGoogleIdToken(idToken, config, nonce);
    if (!identity) {
      return redirectWithError("google_profile_invalid", config.redirectUri);
    }

    const customer = await signInWithGoogle(identity);
    const returnTo = safeReturnTo(
      request.cookies.get(GOOGLE_RETURN_TO_COOKIE)?.value,
    );
    const nextPath = customer.profileComplete
      ? returnTo
      : `/complete-profile?returnTo=${encodeURIComponent(returnTo)}`;
    const response = NextResponse.redirect(
      new URL(nextPath, config.redirectUri),
    );
    response.cookies.set(
      CUSTOMER_SESSION_COOKIE,
      createCustomerSessionToken(customer.id),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: CUSTOMER_SESSION_DURATION_SECONDS,
      },
    );
    clearOAuthCookies(response);
    return response;
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error(`Google sign-in callback failed (${errorType})`);
    const response = redirectWithError(
      error instanceof Error &&
        error.message === "This email is linked to another Google account."
        ? "google_account_conflict"
        : "google_unavailable",
      config.redirectUri,
    );
    return response;
  }
}
