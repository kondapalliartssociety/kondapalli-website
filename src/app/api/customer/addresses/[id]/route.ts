import { Types } from "mongoose";
import {
  customerServerError,
  readJson,
  requireCustomer,
} from "@/lib/customer-api";
import { connectToDatabase } from "@/lib/db";
import { Customer } from "@/models/customer";
import { parseShippingAddress } from "@/validations/order";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json(
        { error: "Shipping address not found." },
        { status: 404 },
      );
    }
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
    const updated = await Customer.updateOne(
      { _id: access.customerId, "shippingAddresses._id": id },
      {
        $set: Object.fromEntries(
          Object.entries(input).map(([key, value]) => [
            `shippingAddresses.$.${key}`,
            value,
          ]),
        ),
      },
    );
    if (updated.matchedCount !== 1) {
      return Response.json(
        { error: "Shipping address not found." },
        { status: 404 },
      );
    }
    return Response.json({ address: { _id: id, ...input } });
  } catch (error) {
    return customerServerError("Updating shipping address failed", error);
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json(
        { error: "Shipping address not found." },
        { status: 404 },
      );
    }
    await connectToDatabase();
    const result = await Customer.updateOne(
      { _id: access.customerId },
      { $pull: { shippingAddresses: { _id: id } } },
    );
    if (result.modifiedCount !== 1) {
      return Response.json(
        { error: "Shipping address not found." },
        { status: 404 },
      );
    }
    return Response.json({ success: true });
  } catch (error) {
    return customerServerError("Deleting shipping address failed", error);
  }
}
