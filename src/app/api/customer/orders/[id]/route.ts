import { Types } from "mongoose";
import { customerServerError, requireCustomer } from "@/lib/customer-api";
import { findCustomerOrder } from "@/lib/orders";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const access = await requireCustomer(request);
    if ("response" in access) return access.response;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }
    const order = await findCustomerOrder(access.customerId, id);
    if (!order)
      return Response.json({ error: "Order not found." }, { status: 404 });
    return Response.json({ order });
  } catch (error) {
    return customerServerError("Reading customer order failed", error);
  }
}
