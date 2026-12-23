import { NextResponse } from "next/server";
import { rejectCrossOriginMutation } from "@/lib/customer-api";
import { CUSTOMER_SESSION_COOKIE } from "@/lib/customer-auth";

export async function POST(request: Request): Promise<Response> {
  const denied = rejectCrossOriginMutation(request);
  if (denied) return denied;

  const response = NextResponse.json({ loggedOut: true });
  response.cookies.set(CUSTOMER_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
