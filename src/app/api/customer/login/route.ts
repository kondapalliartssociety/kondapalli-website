import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import {
  customerServerError,
  readJson,
  rejectCrossOriginMutation,
} from "@/lib/customer-api";
import {
  assertCustomerAuthConfigured,
  CUSTOMER_SESSION_COOKIE,
  CUSTOMER_SESSION_DURATION_SECONDS,
  createCustomerSessionToken,
} from "@/lib/customer-auth";
import { connectToDatabase } from "@/lib/db";
import { Customer } from "@/models/customer";
import type { CustomerProfile } from "@/types/customer";
import { safeReturnTo } from "@/utils/safe-return-to";
import { parseLogin } from "@/validations/customer";

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = rejectCrossOriginMutation(request);
    if (denied) return denied;
    assertCustomerAuthConfigured();
    const body = await readJson(request);
    const parsed = parseLogin(body);
    if (!parsed.value) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }

    await connectToDatabase();
    const customer = await Customer.findOne({ email: parsed.value.email })
      .select("+passwordHash")
      .exec();
    if (
      !customer?.passwordHash ||
      !(await compare(parsed.value.password, customer.passwordHash))
    ) {
      return Response.json(
        { error: "The email or password is incorrect." },
        { status: 401 },
      );
    }

    const profile: CustomerProfile = {
      id: customer._id.toString(),
      name: customer.name,
      email: customer.email,
      phoneNumber: customer.phoneNumber,
      profileComplete: customer.profileComplete,
    };
    const bodyRecord =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {};
    const returnTo =
      typeof bodyRecord.returnTo === "string"
        ? safeReturnTo(bodyRecord.returnTo)
        : "/account";
    const nextPath = profile.profileComplete
      ? returnTo
      : `/complete-profile?returnTo=${encodeURIComponent(returnTo)}`;

    const response = NextResponse.json({ customer: profile, nextPath });
    response.cookies.set(
      CUSTOMER_SESSION_COOKIE,
      createCustomerSessionToken(profile.id),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: CUSTOMER_SESSION_DURATION_SECONDS,
      },
    );
    return response;
  } catch (error) {
    return customerServerError("Customer login failed", error);
  }
}
