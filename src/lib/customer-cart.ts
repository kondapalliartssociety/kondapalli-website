import "server-only";

import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { CustomerCart } from "@/models/customer-cart";
import { Product } from "@/models/product";
import type { CartItemInput, CartLine, CartSummary } from "@/types/cart";

type RawCartItem = {
  product: Types.ObjectId;
  quantity: number;
};

type RawCart = {
  revision: number;
  items: RawCartItem[];
  processedGuestCartIds: string[];
};

type CartProduct = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  price: number;
  originalPrice: number | null;
  stock: number;
  images: { url: string }[];
  category: { name: string; slug: string } | null;
};

export class CartOperationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "CartOperationError";
  }
}

export function parseCartItems(value: unknown): CartItemInput[] | null {
  if (!Array.isArray(value) || value.length > 50) return null;

  const quantities = new Map<string, number>();
  for (const item of value) {
    if (
      typeof item !== "object" ||
      item === null ||
      Array.isArray(item) ||
      !("productId" in item) ||
      !("quantity" in item) ||
      typeof item.productId !== "string" ||
      !Types.ObjectId.isValid(item.productId) ||
      typeof item.quantity !== "number" ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100
    ) {
      return null;
    }

    const productId = new Types.ObjectId(item.productId).toString();
    const quantity = (quantities.get(productId) ?? 0) + item.quantity;
    if (quantity > 100) return null;
    quantities.set(productId, quantity);
  }

  return [...quantities].map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

export function isValidMergeId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

async function getProducts(ids: string[]): Promise<Map<string, CartProduct>> {
  if (ids.length === 0) return new Map();

  const products = await Product.find({
    _id: { $in: ids.map((id) => new Types.ObjectId(id)) },
    isActive: true,
  })
    .select("name slug price originalPrice stock images category")
    .populate({
      path: "category",
      match: { isActive: true },
      select: "name slug",
    })
    .lean<CartProduct[]>();

  return new Map(
    products
      .filter((product) => product.category)
      .map((product) => [String(product._id), product]),
  );
}

function createSummary(
  items: CartItemInput[],
  products: Map<string, CartProduct>,
): { cart: CartSummary; availableItems: CartItemInput[] } {
  const lines: CartLine[] = [];
  const availableItems: CartItemInput[] = [];
  let unavailableCount = 0;
  let adjustedCount = 0;

  for (const item of items) {
    const product = products.get(item.productId);
    if (!product || product.stock < 1 || !product.category) {
      unavailableCount += 1;
      continue;
    }

    const quantity = Math.min(item.quantity, product.stock, 100);
    if (quantity !== item.quantity) adjustedCount += 1;
    availableItems.push({ productId: item.productId, quantity });
    lines.push({
      productId: item.productId,
      name: product.name,
      slug: product.slug,
      imageUrl: product.images[0]?.url ?? null,
      categoryName: product.category.name,
      categorySlug: product.category.slug,
      price: product.price,
      originalPrice: product.originalPrice ?? null,
      quantity,
      stock: product.stock,
    });
  }

  const subtotal = lines.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  return {
    cart: {
      items: lines,
      itemCount: lines.reduce((count, item) => count + item.quantity, 0),
      subtotal,
      total: subtotal,
      unavailableCount,
      adjustedCount,
    },
    availableItems,
  };
}

async function ensureCart(customerId: string): Promise<void> {
  try {
    await CustomerCart.updateOne(
      { customer: customerId },
      { $setOnInsert: { customer: customerId, items: [], revision: 0 } },
      { upsert: true },
    );
  } catch (error) {
    if (
      !(
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      )
    ) {
      throw error;
    }
  }
}

async function readRawCart(customerId: string): Promise<RawCart | null> {
  return CustomerCart.findOne({ customer: customerId })
    .select("revision items processedGuestCartIds")
    .lean<RawCart | null>();
}

async function replaceCartItems(
  customerId: string,
  cart: RawCart,
  items: CartItemInput[],
  mergeId?: string,
): Promise<boolean> {
  const update: Record<string, unknown> = {
    $set: {
      items: items.map((item) => ({
        product: new Types.ObjectId(item.productId),
        quantity: item.quantity,
      })),
    },
    $inc: { revision: 1 },
  };
  if (mergeId) {
    update.$push = {
      processedGuestCartIds: { $each: [mergeId], $slice: -50 },
    };
  }
  const filter: Record<string, unknown> = {
    customer: customerId,
    revision: cart.revision,
  };
  if (mergeId) filter.processedGuestCartIds = { $ne: mergeId };

  const result = await CustomerCart.updateOne(filter, update);
  return result.modifiedCount === 1;
}

export async function getCustomerCart(
  customerId: string,
): Promise<CartSummary> {
  await connectToDatabase();
  const cart = await readRawCart(customerId);
  if (!cart) return createSummary([], new Map()).cart;

  const items = cart.items.map((item) => ({
    productId: String(item.product),
    quantity: item.quantity,
  }));
  const products = await getProducts(items.map((item) => item.productId));
  return createSummary(items, products).cart;
}

export async function validateGuestCart(
  items: CartItemInput[],
): Promise<{ cart: CartSummary; availableItems: CartItemInput[] }> {
  await connectToDatabase();
  const products = await getProducts(items.map((item) => item.productId));
  return createSummary(items, products);
}

export async function addCustomerCartItem(
  customerId: string,
  item: CartItemInput,
): Promise<CartSummary> {
  await connectToDatabase();
  await ensureCart(customerId);
  const requestedProduct = await getProducts([item.productId]);
  const product = requestedProduct.get(item.productId);
  if (!product) {
    throw new CartOperationError("This product is no longer available.", 404);
  }
  if (product.stock < 1) {
    throw new CartOperationError("This product is out of stock.", 409);
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const cart = await readRawCart(customerId);
    if (!cart) break;

    const rawItems = cart.items.map((entry) => ({
      productId: String(entry.product),
      quantity: entry.quantity,
    }));
    const products = await getProducts([
      ...rawItems.map((entry) => entry.productId),
      item.productId,
    ]);
    const currentProduct = products.get(item.productId);
    if (!currentProduct) {
      throw new CartOperationError("This product is no longer available.", 404);
    }
    if (currentProduct.stock < 1) {
      throw new CartOperationError("This product is out of stock.", 409);
    }
    const { availableItems } = createSummary(rawItems, products);
    const previous = availableItems.find(
      (entry) => entry.productId === item.productId,
    );
    const nextQuantity = (previous?.quantity ?? 0) + item.quantity;
    const maximumQuantity = Math.min(currentProduct.stock, 100);
    if (nextQuantity > maximumQuantity) {
      const remaining = Math.max(
        0,
        maximumQuantity - (previous?.quantity ?? 0),
      );
      throw new CartOperationError(
        remaining > 0
          ? `Only ${remaining} more ${remaining === 1 ? "item is" : "items are"} available.`
          : "Your cart already has the available stock.",
        409,
      );
    }

    const nextItems = availableItems.filter(
      (entry) => entry.productId !== item.productId,
    );
    nextItems.push({ productId: item.productId, quantity: nextQuantity });
    if (await replaceCartItems(customerId, cart, nextItems)) {
      return getCustomerCart(customerId);
    }
  }

  throw new CartOperationError(
    "Your cart changed in another request. Please try again.",
    409,
  );
}

export async function setCustomerCartItemQuantity(
  customerId: string,
  productId: string,
  quantity: number,
): Promise<CartSummary> {
  await connectToDatabase();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const cart = await readRawCart(customerId);
    if (!cart) break;
    const rawItems = cart.items.map((entry) => ({
      productId: String(entry.product),
      quantity: entry.quantity,
    }));
    const existing = rawItems.find((item) => item.productId === productId);
    if (!existing) {
      throw new CartOperationError("This item is not in your cart.", 404);
    }
    const otherItems = rawItems.filter((item) => item.productId !== productId);
    const validOthers = await getProducts([
      ...otherItems.map((item) => item.productId),
      productId,
    ]);
    const product = validOthers.get(productId);
    if (!product || product.stock < 1) {
      throw new CartOperationError("This product is no longer available.", 404);
    }
    if (quantity > product.stock) {
      throw new CartOperationError(
        `Only ${product.stock} ${product.stock === 1 ? "item is" : "items are"} available.`,
        409,
      );
    }
    if (quantity > 100) {
      throw new CartOperationError(
        "The maximum quantity for an item is 100.",
        400,
      );
    }
    const { availableItems } = createSummary(otherItems, validOthers);
    availableItems.push({ productId, quantity });
    if (await replaceCartItems(customerId, cart, availableItems)) {
      return getCustomerCart(customerId);
    }
  }

  throw new CartOperationError(
    "Your cart changed in another request. Please try again.",
    409,
  );
}

export async function removeCustomerCartItem(
  customerId: string,
  productId: string,
): Promise<CartSummary> {
  await connectToDatabase();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const cart = await readRawCart(customerId);
    if (!cart) return createSummary([], new Map()).cart;
    const items = cart.items
      .map((item) => ({
        productId: String(item.product),
        quantity: item.quantity,
      }))
      .filter((item) => item.productId !== productId);
    if (await replaceCartItems(customerId, cart, items)) {
      return getCustomerCart(customerId);
    }
  }
  throw new CartOperationError(
    "Your cart changed in another request. Please try again.",
    409,
  );
}

export async function mergeGuestCart(
  customerId: string,
  mergeId: string,
  guestItems: CartItemInput[],
): Promise<{ cart: CartSummary; duplicate: boolean }> {
  await connectToDatabase();
  await ensureCart(customerId);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const cart = await readRawCart(customerId);
    if (!cart) break;
    if ((cart.processedGuestCartIds ?? []).includes(mergeId)) {
      return { cart: await getCustomerCart(customerId), duplicate: true };
    }

    const existingItems = cart.items.map((item) => ({
      productId: String(item.product),
      quantity: item.quantity,
    }));
    const products = await getProducts([
      ...existingItems.map((item) => item.productId),
      ...guestItems.map((item) => item.productId),
    ]);
    const current = createSummary(existingItems, products);
    const combined = new Map(
      current.availableItems.map((item) => [item.productId, item.quantity]),
    );
    let adjustedCount = current.cart.adjustedCount;
    let unavailableCount = 0;
    for (const guestItem of guestItems) {
      const product = products.get(guestItem.productId);
      if (!product || product.stock < 1) {
        unavailableCount += 1;
        continue;
      }
      const previous = combined.get(guestItem.productId) ?? 0;
      const nextQuantity = Math.min(
        product.stock,
        100,
        previous + guestItem.quantity,
      );
      if (nextQuantity !== previous + guestItem.quantity) {
        adjustedCount += 1;
      }
      combined.set(guestItem.productId, nextQuantity);
    }

    const mergedItems = [...combined].map(([productId, quantity]) => ({
      productId,
      quantity,
    }));
    if (await replaceCartItems(customerId, cart, mergedItems, mergeId)) {
      const summary = await getCustomerCart(customerId);
      return {
        cart: {
          ...summary,
          adjustedCount: summary.adjustedCount + adjustedCount,
          unavailableCount: summary.unavailableCount + unavailableCount,
        },
        duplicate: false,
      };
    }
  }

  throw new CartOperationError(
    "Your cart changed in another request. Please try again.",
    409,
  );
}
