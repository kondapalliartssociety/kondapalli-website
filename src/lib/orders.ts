import "server-only";

import { randomBytes } from "node:crypto";
import mongoose, { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Category } from "@/models/category";
import { Customer } from "@/models/customer";
import { CustomerCart } from "@/models/customer-cart";
import { Order } from "@/models/order";
import { Product } from "@/models/product";
import {
  canTransitionOrderStatus,
  type OrderStatus,
  type ShippingAddressInput,
} from "@/validations/order";

type CartRecord = {
  revision: number;
  items: { product: Types.ObjectId; quantity: number }[];
};

type OrderProduct = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  category: Types.ObjectId;
  price: number;
  stock: number;
  isActive: boolean;
  images: { url: string }[];
};

type CustomerRecord = {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phoneNumber: string;
  profileComplete: boolean;
};

export type CustomerOrderView = {
  _id: Types.ObjectId;
  orderNumber: string;
  customerSnapshot: { name: string; email: string; phoneNumber: string };
  items: {
    product: Types.ObjectId;
    name: string;
    slug: string;
    imageUrl: string | null;
    price: number;
    quantity: number;
  }[];
  shippingAddress: ShippingAddressInput;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: "Pending" | "Paid" | "Failed" | "Refunded";
  createdAt: Date;
  updatedAt: Date;
};

export class OrderOperationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "OrderOperationError";
  }
}

type CreateOrderInput = {
  customerId: string;
  address: ShippingAddressInput;
  idempotencyKey: string;
};

function createOrderNumber(): string {
  return `KB-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

function transactionUnsupported(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const record = error as {
    code?: unknown;
    codeName?: unknown;
    message?: unknown;
  };
  const message = typeof record.message === "string" ? record.message : "";
  return (
    record.code === 20 ||
    record.codeName === "IllegalOperation" ||
    /transaction numbers are only allowed|does not support transactions|replica set member or mongos/i.test(
      message,
    )
  );
}

function errorType(error: unknown): string {
  return error instanceof Error ? error.name : "Unknown error";
}

async function loadOrderData(
  customerId: string,
  session?: mongoose.ClientSession,
): Promise<{
  customer: CustomerRecord;
  cart: CartRecord;
  items: {
    productId: Types.ObjectId;
    name: string;
    slug: string;
    imageUrl: string | null;
    price: number;
    quantity: number;
  }[];
  subtotal: number;
}> {
  let customerQuery = Customer.findById(customerId).select(
    "_id name email phoneNumber profileComplete",
  );
  let cartQuery = CustomerCart.findOne({ customer: customerId }).select(
    "revision items",
  );
  if (session) {
    customerQuery = customerQuery.session(session);
    cartQuery = cartQuery.session(session);
  }
  const [customer, cart] = await Promise.all([
    customerQuery.lean<CustomerRecord | null>(),
    cartQuery.lean<CartRecord | null>(),
  ]);
  if (!customer)
    throw new OrderOperationError("Customer account not found.", 404);
  if (!customer.profileComplete) {
    throw new OrderOperationError(
      "Complete your profile before checkout.",
      409,
    );
  }
  if (!cart || cart.items.length === 0) {
    throw new OrderOperationError("Your shopping bag is empty.", 409);
  }

  const quantities = new Map<string, number>();
  for (const item of cart.items) {
    const id = item.product.toString();
    quantities.set(id, (quantities.get(id) ?? 0) + item.quantity);
  }
  const ids = [...quantities.keys()].map((id) => new Types.ObjectId(id));
  let productsQuery = Product.find({
    _id: { $in: ids },
    isActive: true,
  }).select("_id name slug price stock isActive images");
  if (session) productsQuery = productsQuery.session(session);
  const products = await productsQuery.lean<OrderProduct[]>();
  const activeCategoryIds = await Category.find({
    _id: { $in: products.map((product) => product.category) },
    isActive: true,
  })
    .select("_id")
    .lean<{ _id: Types.ObjectId }[]>();
  const activeCategories = new Set(
    activeCategoryIds.map((category) => String(category._id)),
  );
  const productMap = new Map(
    products.map((product) => [String(product._id), product]),
  );
  const items = [...quantities].map(([id, quantity]) => {
    const product = productMap.get(id);
    if (!product || !activeCategories.has(String(product.category))) {
      throw new OrderOperationError(
        "A product in your bag is no longer available. Review your bag and try again.",
        409,
      );
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100) {
      throw new OrderOperationError("A product quantity is invalid.", 400);
    }
    if (product.stock < quantity) {
      throw new OrderOperationError(
        `${product.name} does not have enough stock for this order.`,
        409,
      );
    }
    return {
      productId: product._id,
      name: product.name,
      slug: product.slug,
      imageUrl: product.images[0]?.url ?? null,
      price: product.price,
      quantity,
    };
  });
  const subtotal =
    Math.round(
      items.reduce((total, item) => total + item.price * item.quantity, 0) *
        100,
    ) / 100;
  return { customer, cart, items, subtotal };
}

function orderDocument(
  input: CreateOrderInput,
  data: Awaited<ReturnType<typeof loadOrderData>>,
) {
  return {
    orderNumber: createOrderNumber(),
    idempotencyKey: input.idempotencyKey,
    cartRevision: data.cart.revision,
    customer: data.customer._id,
    customerSnapshot: {
      name: data.customer.name,
      email: data.customer.email,
      phoneNumber: data.customer.phoneNumber,
    },
    items: data.items.map((item) => ({
      product: item.productId,
      name: item.name,
      slug: item.slug,
      imageUrl: item.imageUrl,
      price: item.price,
      quantity: item.quantity,
    })),
    shippingAddress: input.address,
    subtotal: data.subtotal,
    deliveryCharge: 0,
    discount: 0,
    totalAmount: data.subtotal,
    status: "Pending",
    paymentMethod: "unselected",
    paymentStatus: "Pending",
  };
}

async function createOrderWithTransaction(
  input: CreateOrderInput,
): Promise<{ order: { _id: Types.ObjectId; orderNumber: string } }> {
  const session = await mongoose.startSession();
  let order: { _id: Types.ObjectId; orderNumber: string } | null = null;
  try {
    await session.withTransaction(async () => {
      const data = await loadOrderData(input.customerId, session);
      for (const item of data.items) {
        const updated = await Product.updateOne(
          {
            _id: item.productId,
            isActive: true,
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { session },
        );
        if (updated.modifiedCount !== 1) {
          throw new OrderOperationError(
            "Stock changed while placing your order. Please review your bag.",
            409,
          );
        }
      }
      const [created] = await Order.create([orderDocument(input, data)], {
        session,
      });
      const cleared = await CustomerCart.updateOne(
        { customer: input.customerId, revision: data.cart.revision },
        { $set: { items: [] }, $inc: { revision: 1 } },
        { session },
      );
      if (cleared.modifiedCount !== 1) {
        throw new OrderOperationError(
          "Your shopping bag changed. Please review it and try again.",
          409,
        );
      }
      order = { _id: created._id, orderNumber: created.orderNumber };
    });
  } finally {
    await session.endSession();
  }
  if (!order) throw new Error("Order transaction completed without an order.");
  return { order };
}

async function createOrderWithoutTransactions(
  input: CreateOrderInput,
): Promise<{ order: { _id: Types.ObjectId; orderNumber: string } }> {
  const data = await loadOrderData(input.customerId);
  const decremented: { id: Types.ObjectId; quantity: number }[] = [];
  let createdOrder: { _id: Types.ObjectId; orderNumber: string } | null = null;
  try {
    for (const item of data.items) {
      const result = await Product.updateOne(
        { _id: item.productId, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
      );
      if (result.modifiedCount !== 1) {
        throw new OrderOperationError(
          "Stock changed while placing your order. Please review your bag.",
          409,
        );
      }
      decremented.push({ id: item.productId, quantity: item.quantity });
    }
    const [created] = await Order.create([orderDocument(input, data)]);
    createdOrder = { _id: created._id, orderNumber: created.orderNumber };
    const cleared = await CustomerCart.updateOne(
      { customer: input.customerId, revision: data.cart.revision },
      { $set: { items: [] }, $inc: { revision: 1 } },
    );
    if (cleared.modifiedCount !== 1) {
      throw new OrderOperationError(
        "Your shopping bag changed. Please review it and try again.",
        409,
      );
    }
    return { order: createdOrder };
  } catch (error) {
    if (createdOrder) {
      try {
        const deleted = await Order.deleteOne({ _id: createdOrder._id });
        if (deleted.deletedCount !== 1) {
          throw new Error("The uncommitted order could not be removed.");
        }
      } catch (cleanupError) {
        console.error(`Order recovery failed (${errorType(cleanupError)})`);
        throw new Error(
          "Order recovery is incomplete. Retry checkout with the same browser session.",
        );
      }
    }
    for (const item of decremented) {
      try {
        const restored = await Product.updateOne(
          { _id: item.id },
          { $inc: { stock: item.quantity } },
        );
        if (restored.matchedCount !== 1) {
          throw new Error("Product stock could not be restored.");
        }
      } catch (rollbackError) {
        console.error(
          `Order stock rollback failed (${errorType(rollbackError)})`,
        );
        throw new Error(
          "Order rollback failed; manual stock reconciliation is required.",
        );
      }
    }
    throw error;
  }
}

export async function createCustomerOrder(input: CreateOrderInput): Promise<{
  order: { _id: Types.ObjectId; orderNumber: string };
  duplicate: boolean;
}> {
  await connectToDatabase();
  const existing = await Order.findOne({
    customer: input.customerId,
    idempotencyKey: input.idempotencyKey,
  })
    .select("_id orderNumber cartRevision")
    .lean<{
      _id: Types.ObjectId;
      orderNumber: string;
      cartRevision: number;
    } | null>();
  if (existing) {
    await clearCartForCommittedOrder(input.customerId, existing.cartRevision);
    return { order: existing, duplicate: true };
  }

  let created: { order: { _id: Types.ObjectId; orderNumber: string } };
  try {
    try {
      created = await createOrderWithTransaction(input);
    } catch (error) {
      if (!transactionUnsupported(error)) throw error;
      created = await createOrderWithoutTransactions(input);
    }
  } catch (error) {
    const duplicate =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000;
    if (duplicate) {
      const raced = await Order.findOne({
        customer: input.customerId,
        idempotencyKey: input.idempotencyKey,
      })
        .select("_id orderNumber cartRevision")
        .lean<{
          _id: Types.ObjectId;
          orderNumber: string;
          cartRevision: number;
        } | null>();
      if (raced) {
        await clearCartForCommittedOrder(input.customerId, raced.cartRevision);
        return { order: raced, duplicate: true };
      }
    }
    throw error;
  }
  return { ...created, duplicate: false };
}

async function clearCartForCommittedOrder(
  customerId: string,
  cartRevision: number,
): Promise<void> {
  await CustomerCart.updateOne(
    { customer: customerId, revision: cartRevision },
    { $set: { items: [] }, $inc: { revision: 1 } },
  );
}

export async function findCustomerOrder(customerId: string, orderId: string) {
  if (!Types.ObjectId.isValid(orderId)) return null;
  await connectToDatabase();
  return Order.findOne({ _id: orderId, customer: customerId })
    .select("-idempotencyKey -cartRevision")
    .lean<CustomerOrderView | null>();
}

export async function findCustomerOrders(customerId: string) {
  await connectToDatabase();
  return Order.find({ customer: customerId })
    .select("-idempotencyKey -cartRevision")
    .sort({ createdAt: -1 })
    .lean<CustomerOrderView[]>();
}

export async function updateAdminOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
) {
  await connectToDatabase();
  const session = await mongoose.startSession();
  let unsupported = false;
  try {
    try {
      await session.withTransaction(async () => {
        const order = await Order.findById(orderId)
          .select("status items")
          .session(session)
          .lean<{
            status: OrderStatus;
            items: { product: Types.ObjectId; quantity: number }[];
          } | null>();
        if (!order) throw new OrderOperationError("Order not found.", 404);
        if (!canTransitionOrderStatus(order.status, nextStatus)) {
          throw new OrderOperationError(
            `Order status cannot move from ${order.status} to ${nextStatus}.`,
            409,
          );
        }
        const updated = await Order.updateOne(
          { _id: orderId, status: order.status },
          { $set: { status: nextStatus } },
          { session },
        );
        if (updated.modifiedCount !== 1) {
          throw new OrderOperationError(
            "The order changed in another request. Refresh and try again.",
            409,
          );
        }
        if (nextStatus === "Cancelled") {
          for (const item of order.items) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session },
            );
          }
        }
      });
    } catch (error) {
      if (!transactionUnsupported(error)) throw error;
      unsupported = true;
    }
  } finally {
    await session.endSession();
  }

  if (unsupported) {
    const order = await Order.findById(orderId).select("status items").lean<{
      status: OrderStatus;
      items: { product: Types.ObjectId; quantity: number }[];
    } | null>();
    if (!order) throw new OrderOperationError("Order not found.", 404);
    if (!canTransitionOrderStatus(order.status, nextStatus)) {
      throw new OrderOperationError(
        `Order status cannot move from ${order.status} to ${nextStatus}.`,
        409,
      );
    }
    const updated = await Order.updateOne(
      { _id: orderId, status: order.status },
      { $set: { status: nextStatus } },
    );
    if (updated.modifiedCount !== 1) {
      throw new OrderOperationError(
        "The order changed in another request. Refresh and try again.",
        409,
      );
    }
    if (nextStatus === "Cancelled") {
      const restored: { product: Types.ObjectId; quantity: number }[] = [];
      try {
        for (const item of order.items) {
          const result = await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
          );
          if (result.matchedCount !== 1) {
            throw new Error("Product stock could not be restored.");
          }
          restored.push(item);
        }
      } catch (error) {
        let rollbackFailed = false;
        for (const item of restored) {
          try {
            const reverted = await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: -item.quantity } },
            );
            if (reverted.matchedCount !== 1) rollbackFailed = true;
          } catch (rollbackError) {
            console.error(
              `Order cancellation rollback failed (${errorType(rollbackError)})`,
            );
            rollbackFailed = true;
          }
        }
        try {
          const revertedOrder = await Order.updateOne(
            { _id: orderId, status: nextStatus },
            { $set: { status: order.status } },
          );
          if (revertedOrder.matchedCount !== 1) rollbackFailed = true;
        } catch (rollbackError) {
          console.error(
            `Order status rollback failed (${errorType(rollbackError)})`,
          );
          rollbackFailed = true;
        }
        if (rollbackFailed) {
          throw new Error(
            "Order cancellation recovery failed; manual stock reconciliation is required.",
          );
        }
        throw error;
      }
    }
  }

  return Order.findById(orderId).select("-idempotencyKey -cartRevision").lean();
}
