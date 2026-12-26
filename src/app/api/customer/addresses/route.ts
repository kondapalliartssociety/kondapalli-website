import { Types } from "mongoose";
import { connection } from "next/server";
import {
  customerServerError,
  readJson,
  requireCustomer,
} from "@/lib/customer-api";
import { connectToDatabase } from "@/lib/db";
import { Customer } from "@/models/customer";
import { parseShippingAddress } from "@/validations/order";

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    const access = await requireCustomer(request);
    if ("response" in access) return access.response;
    await connectToDatabase();
    const customer = await Customer.findById(access.customerId)
      .select("shippingAddresses")
      .lean();
    return Response.json({ addresses: customer?.shippingAddresses ?? [] });
  } catch (error) {
    return customerServerError("Reading shipping addresses failed", error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const body = await readJson(request);
    const input =
      typeof body === "object" && body !== null && "address" in body
        ? parseShippingAddress(body.address)
        : null;
    if (!input) {
      return Response.json(
        { error: "Enter all required shipping address details." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const addressId = new Types.ObjectId();
    const result = await Customer.updateOne(
      { _id: access.customerId, "shippingAddresses.9": { $exists: false } },
      { $push: { shippingAddresses: { _id: addressId, ...input } } },
    );
    if (result.modifiedCount !== 1) {
      return Response.json(
        { error: "You can save up to 10 shipping addresses." },
        { status: 409 },
      );
    }
    return Response.json(
      { address: { _id: addressId, ...input } },
      { status: 201 },
    );
  } catch (error) {
    return customerServerError("Saving shipping address failed", error);
  }
}
