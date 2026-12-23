import { cartErrorResponse } from "@/lib/cart-api";
import { readJson, requireCustomer } from "@/lib/customer-api";
import {
  isValidMergeId,
  mergeGuestCart,
  parseCartItems,
} from "@/lib/customer-cart";

export async function POST(request: Request): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const body = await readJson(request);
    const record =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {};
    const items = parseCartItems(record.items);
    if (!items || !isValidMergeId(record.mergeId)) {
      return Response.json({ error: "Invalid guest cart." }, { status: 400 });
    }
    const result = await mergeGuestCart(
      access.customerId,
      record.mergeId,
      items,
    );
    return Response.json(result);
  } catch (error) {
    return cartErrorResponse(error);
  }
}
