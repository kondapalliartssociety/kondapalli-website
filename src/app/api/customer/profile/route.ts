import { connection } from "next/server";
import {
  customerServerError,
  readJson,
  requireCustomer,
} from "@/lib/customer-api";
import { connectToDatabase } from "@/lib/db";
import { Customer } from "@/models/customer";
import type { CustomerProfile } from "@/types/customer";
import { parseProfileInput } from "@/validations/customer";

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    const access = await requireCustomer(request);
    if ("response" in access) return access.response;

    await connectToDatabase();
    const customer = await Customer.findById(access.customerId)
      .select("_id name email phoneNumber profileComplete")
      .lean<{
        _id: { toString(): string };
        name: string;
        email: string;
        phoneNumber: string;
        profileComplete: boolean;
      } | null>();
    if (!customer) {
      return Response.json(
        { error: "Customer account not found." },
        { status: 404 },
      );
    }
    const profile: CustomerProfile = {
      id: customer._id.toString(),
      name: customer.name,
      email: customer.email,
      phoneNumber: customer.phoneNumber,
      profileComplete: customer.profileComplete,
    };
    return Response.json({ customer: profile });
  } catch (error) {
    return customerServerError("Reading customer profile failed", error);
  }
}

export async function PATCH(request: Request): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const parsed = parseProfileInput(await readJson(request));
    if (!parsed.value) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }

    await connectToDatabase();
    const customer = await Customer.findByIdAndUpdate(
      access.customerId,
      {
        $set: {
          name: parsed.value.name,
          phoneNumber: parsed.value.phoneNumber,
          profileComplete: true,
        },
      },
      { new: true, runValidators: true },
    )
      .select("_id name email phoneNumber profileComplete")
      .lean<{
        _id: { toString(): string };
        name: string;
        email: string;
        phoneNumber: string;
        profileComplete: boolean;
      } | null>();
    if (!customer) {
      return Response.json(
        { error: "Customer account not found." },
        { status: 404 },
      );
    }
    const profile: CustomerProfile = {
      id: customer._id.toString(),
      name: customer.name,
      email: customer.email,
      phoneNumber: customer.phoneNumber,
      profileComplete: customer.profileComplete,
    };
    return Response.json({ customer: profile });
  } catch (error) {
    return customerServerError("Updating customer profile failed", error);
  }
}
