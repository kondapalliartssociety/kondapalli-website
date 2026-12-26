import { connection } from "next/server";
import { requireAdmin, serverError } from "@/lib/admin-api";
import { connectToDatabase } from "@/lib/db";
import { Order } from "@/models/order";
import { isOrderStatus, ORDER_STATUSES } from "@/validations/order";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const url = new URL(request.url);
    const page = Number(url.searchParams.get("page") ?? 1);
    const limit = Number(url.searchParams.get("limit") ?? 20);
    const search = (url.searchParams.get("search") ?? "").trim().slice(0, 100);
    const status = url.searchParams.get("status") ?? "all";
    const from = url.searchParams.get("from") ?? "";
    const to = url.searchParams.get("to") ?? "";
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 50 ||
      (status !== "all" && !isOrderStatus(status)) ||
      (from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) ||
      (to && !/^\d{4}-\d{2}-\d{2}$/.test(to))
    ) {
      return Response.json(
        { error: "Invalid order filters." },
        { status: 400 },
      );
    }

    const filter: Record<string, unknown> = {};
    if (status !== "all") filter.status = status;
    if (search) {
      const pattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { orderNumber: pattern },
        { "customerSnapshot.name": pattern },
        { "customerSnapshot.email": pattern },
        { "customerSnapshot.phoneNumber": pattern },
      ];
    }
    if (from || to) {
      const createdAt: Record<string, Date> = {};
      if (from) createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
      if (to) createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
      filter.createdAt = createdAt;
    }
    await connectToDatabase();
    const [orders, total] = await Promise.all([
      Order.find(filter)
        .select("-idempotencyKey -cartRevision")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);
    return Response.json({
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      statuses: ORDER_STATUSES,
    });
  } catch (error) {
    return serverError("Order listing failed", error);
  }
}
