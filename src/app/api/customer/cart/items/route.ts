import { cartErrorResponse } from "@/lib/cart-api";
import { readJson, requireCustomer } from "@/lib/customer-api";
import { addCustomerCartItem, parseCartItems } from "@/lib/customer-cart";

export async function POST(request: Request): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const body = await readJson(request);
    const record =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {};
    const items = parseCartItems([
      { productId: record.productId, quantity: record.quantity },
    ]);
    if (!items) {
      return Response.json(
        { error: "Enter a valid product and quantity." },
        { status: 400 },
      );
    }
    const cart = await addCustomerCartItem(access.customerId, items[0]);
    return Response.json({ cart });
  } catch (error) {
    return cartErrorResponse(error);
  }
}
