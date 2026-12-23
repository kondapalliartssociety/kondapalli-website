import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import {
  customerServerError,
  isDuplicateKeyError,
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
import { parseRegistration } from "@/validations/customer";

function setSession(response: NextResponse, customerId: string): void {
  response.cookies.set(
    CUSTOMER_SESSION_COOKIE,
    createCustomerSessionToken(customerId),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: CUSTOMER_SESSION_DURATION_SECONDS,
    },
  );
}

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = rejectCrossOriginMutation(request);
    if (denied) return denied;
    assertCustomerAuthConfigured();
    const parsed = parseRegistration(await readJson(request));
    if (!parsed.value) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }

    await connectToDatabase();
    const customer = await Customer.create({
      name: parsed.value.name,
      email: parsed.value.email,
      phoneNumber: parsed.value.phoneNumber,
      passwordHash: await hash(parsed.value.password, 12),
      profileComplete: true,
    });
    const profile: CustomerProfile = {
      id: customer._id.toString(),
      name: customer.name,
      email: customer.email,
      phoneNumber: customer.phoneNumber,
      profileComplete: customer.profileComplete,
    };
    const response = NextResponse.json(
      { customer: profile, nextPath: "/account" },
      { status: 201 },
    );
    setSession(response, profile.id);
    return response;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return Response.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    return customerServerError("Customer registration failed", error);
  }
}
