import { Types } from "mongoose";
import { connection } from "next/server";
import {
  customerServerError,
  readJson,
  requireCustomer,
} from "@/lib/customer-api";
import {
  createCustomerOrder,
  findCustomerOrders,
  OrderOperationError,
} from "@/lib/orders";
import { parseShippingAddress } from "@/validations/order";

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    const access = await requireCustomer(request);
    if ("response" in access) return access.response;
    const orders = await findCustomerOrders(access.customerId);
    return Response.json({ orders });
  } catch (error) {
    return customerServerError("Reading customer orders failed", error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    if (!access.profileComplete) {
      return Response.json(
        { error: "Complete your profile before checkout." },
        { status: 409 },
      );
    }
    const body = await readJson(request);
    const record =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {};
    const address = parseShippingAddress(record.address);
    if (!address) {
      return Response.json(
        { error: "Enter all required shipping address details." },
        { status: 400 },
      );
    }
    if (
      typeof record.idempotencyKey !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        record.idempotencyKey,
      )
    ) {
      return Response.json(
        { error: "Refresh checkout and try again." },
        { status: 400 },
      );
    }
    const result = await createCustomerOrder({
      customerId: new Types.ObjectId(access.customerId).toString(),
      address,
      idempotencyKey: record.idempotencyKey,
    });
    return Response.json(
      {
        orderId: String(result.order._id),
        orderNumber: result.order.orderNumber,
        duplicate: result.duplicate,
      },
      { status: result.duplicate ? 200 : 201 },
    );
  } catch (error) {
    if (error instanceof OrderOperationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return customerServerError("Order creation failed", error);
  }
}
