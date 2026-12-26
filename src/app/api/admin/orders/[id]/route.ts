import { Types } from "mongoose";
import { connection } from "next/server";
import { requireAdmin, serverError } from "@/lib/admin-api";
import { connectToDatabase } from "@/lib/db";
import { OrderOperationError, updateAdminOrderStatus } from "@/lib/orders";
import { Order } from "@/models/order";
import { isOrderStatus } from "@/validations/order";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  await connection();
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }
    await connectToDatabase();
    const order = await Order.findById(id)
      .select("-idempotencyKey -cartRevision")
      .lean();
    if (!order)
      return Response.json({ error: "Order not found." }, { status: 404 });
    return Response.json({ order });
  } catch (error) {
    return serverError("Order lookup failed", error);
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const denied = await requireAdmin(request, true);
    if (denied) return denied;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }
    const body: unknown = await request.json().catch(() => null);
    const status =
      typeof body === "object" && body !== null && "status" in body
        ? body.status
        : null;
    if (!isOrderStatus(status)) {
      return Response.json(
        { error: "Choose a valid order status." },
        { status: 400 },
      );
    }
    const order = await updateAdminOrderStatus(id, status);
    return Response.json({ order });
  } catch (error) {
    if (error instanceof OrderOperationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return serverError("Order status update failed", error);
  }
}
