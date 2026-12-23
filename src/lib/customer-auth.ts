import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { Types } from "mongoose";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { connectToDatabase } from "@/lib/db";
import { Customer } from "@/models/customer";
import type { CustomerProfile } from "@/types/customer";

export const CUSTOMER_SESSION_COOKIE = "kondapalli_customer_session";
export const CUSTOMER_SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30;

type CustomerSessionClaims = {
  sub: string;
  exp: number;
};

function getCustomerSessionSecret(): string {
  const secret = process.env.CUSTOMER_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("CUSTOMER_SESSION_SECRET must contain at least 32 bytes.");
  }
  return secret;
}

function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function parseClaims(value: unknown): CustomerSessionClaims | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  return typeof record.sub === "string" &&
    Types.ObjectId.isValid(record.sub) &&
    typeof record.exp === "number" &&
    Number.isSafeInteger(record.exp) &&
    record.exp > Math.floor(Date.now() / 1000)
    ? { sub: record.sub, exp: record.exp }
    : null;
}

export function assertCustomerAuthConfigured(): void {
  getCustomerSessionSecret();
}

export function createCustomerSessionToken(customerId: string): string {
  const claims: CustomerSessionClaims = {
    sub: customerId,
    exp: Math.floor(Date.now() / 1000) + CUSTOMER_SESSION_DURATION_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${encoded}.${sign(encoded, getCustomerSessionSecret())}`;
}

export function verifyCustomerSessionToken(
  token: string,
): CustomerSessionClaims | null {
  const [encoded, signature, extra] = token.split(".");
  if (!encoded || !signature || extra !== undefined) return null;

  const expected = Buffer.from(
    sign(encoded, getCustomerSessionSecret()),
    "base64url",
  );
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }
  try {
    const payload: unknown = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    );
    return parseClaims(payload);
  } catch {
    return null;
  }
}

export async function getCustomerSession(): Promise<CustomerProfile | null> {
  const token = (await cookies()).get(CUSTOMER_SESSION_COOKIE)?.value;
  if (!token) return null;

  const claims = verifyCustomerSessionToken(token);
  if (!claims) return null;

  await io();
  await connectToDatabase();
  const customer = await Customer.findById(claims.sub)
    .select("_id name email phoneNumber profileComplete")
    .lean<{
      _id: Types.ObjectId;
      name: string;
      email: string;
      phoneNumber: string;
      profileComplete: boolean;
    } | null>();
  if (!customer) return null;

  return {
    id: String(customer._id),
    name: customer.name,
    email: customer.email,
    phoneNumber: customer.phoneNumber,
    profileComplete: customer.profileComplete,
  };
}
