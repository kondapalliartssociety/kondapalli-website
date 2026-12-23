import "server-only";

import { isDuplicateKeyError } from "@/lib/customer-api";
import { connectToDatabase } from "@/lib/db";
import type { GoogleIdentity } from "@/lib/google-oauth";
import { Customer } from "@/models/customer";
import type { CustomerProfile } from "@/types/customer";
import { parseProfileInput } from "@/validations/customer";

type CustomerDocument = {
  _id: { toString(): string };
  name: string;
  email: string;
  phoneNumber: string;
  profileComplete: boolean;
  googleSub?: string;
  save(): Promise<unknown>;
};

function toProfile(customer: CustomerDocument): CustomerProfile {
  return {
    id: customer._id.toString(),
    name: customer.name,
    email: customer.email,
    phoneNumber: customer.phoneNumber,
    profileComplete: customer.profileComplete,
  };
}

async function findGoogleCustomer(
  identity: GoogleIdentity,
): Promise<CustomerDocument | null> {
  const bySubject = await Customer.findOne({ googleSub: identity.sub })
    .select("+googleSub")
    .exec();
  if (bySubject) return bySubject;
  return Customer.findOne({ email: identity.email })
    .select("+googleSub")
    .exec();
}

function isProfileComplete(customer: CustomerDocument): boolean {
  return Boolean(
    parseProfileInput({
      name: customer.name,
      phoneNumber: customer.phoneNumber,
    }).value,
  );
}

export async function signInWithGoogle(
  identity: GoogleIdentity,
): Promise<CustomerProfile> {
  await connectToDatabase();
  const existing = await findGoogleCustomer(identity);
  if (existing) {
    if (existing.googleSub && existing.googleSub !== identity.sub) {
      throw new Error("This email is linked to another Google account.");
    }
    existing.googleSub = identity.sub;
    existing.profileComplete = isProfileComplete(existing);
    await existing.save();
    return toProfile(existing);
  }

  try {
    const customer = await Customer.create({
      name: identity.name,
      email: identity.email,
      phoneNumber: "",
      googleSub: identity.sub,
      profileComplete: false,
    });
    return toProfile(customer);
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const raced = await findGoogleCustomer(identity);
    if (!raced || (raced.googleSub && raced.googleSub !== identity.sub)) {
      throw new Error("This Google account could not be linked.");
    }
    raced.googleSub = identity.sub;
    raced.profileComplete = isProfileComplete(raced);
    await raced.save();
    return toProfile(raced);
  }
}
