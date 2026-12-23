import { cartErrorResponse } from "@/lib/cart-api";
import { readJson, rejectCrossOriginMutation } from "@/lib/customer-api";
import { parseCartItems, validateGuestCart } from "@/lib/customer-cart";

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = rejectCrossOriginMutation(request);
    if (denied) return denied;
    const body = await readJson(request);
    const record =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {};
    const items = parseCartItems(record.items);
    if (!items) {
      return Response.json({ error: "Invalid cart items." }, { status: 400 });
    }
    const result = await validateGuestCart(items);
    return Response.json(result);
  } catch (error) {
    return cartErrorResponse(error);
  }
}
