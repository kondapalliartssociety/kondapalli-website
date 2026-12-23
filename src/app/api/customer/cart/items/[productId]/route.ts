import { Types } from "mongoose";
import { cartErrorResponse } from "@/lib/cart-api";
import { readJson, requireCustomer } from "@/lib/customer-api";
import {
  removeCustomerCartItem,
  setCustomerCartItemQuantity,
} from "@/lib/customer-cart";

type RouteContext = { params: Promise<{ productId: string }> };

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const { productId } = await context.params;
    if (!Types.ObjectId.isValid(productId)) {
      return Response.json({ error: "Invalid product." }, { status: 400 });
    }
    const body = await readJson(request);
    const quantity =
      typeof body === "object" && body !== null && "quantity" in body
        ? body.quantity
        : null;
    if (
      typeof quantity !== "number" ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > 100
    ) {
      return Response.json(
        { error: "Quantity must be between 1 and 100." },
        { status: 400 },
      );
    }
    const cart = await setCustomerCartItemQuantity(
      access.customerId,
      new Types.ObjectId(productId).toString(),
      quantity,
    );
    return Response.json({ cart });
  } catch (error) {
    return cartErrorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const { productId } = await context.params;
    if (!Types.ObjectId.isValid(productId)) {
      return Response.json({ error: "Invalid product." }, { status: 400 });
    }
    const cart = await removeCustomerCartItem(
      access.customerId,
      new Types.ObjectId(productId).toString(),
    );
    return Response.json({ cart });
  } catch (error) {
    return cartErrorResponse(error);
  }
}
