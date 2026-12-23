import { connection } from "next/server";
import { cartErrorResponse } from "@/lib/cart-api";
import { requireCustomer } from "@/lib/customer-api";
import { getCustomerCart } from "@/lib/customer-cart";

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    const access = await requireCustomer(request);
    if ("response" in access) return access.response;
    return Response.json({ cart: await getCustomerCart(access.customerId) });
  } catch (error) {
    return cartErrorResponse(error);
  }
}
