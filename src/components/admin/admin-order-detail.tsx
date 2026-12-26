"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type OrderDetails = {
  _id: string;
  orderNumber: string;
  customerSnapshot: { name: string; email: string; phoneNumber: string };
  items: {
    product: string;
    name: string;
    imageUrl: string | null;
    price: number;
    quantity: number;
  }[];
  shippingAddress: {
    label: string;
    buildingStreet: string;
    locality: string;
    city: string;
    state: string;
    postalCode: string;
    landmark: string;
  };
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
};

const STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];
const STATUS_TRANSITIONS: Record<string, string[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Processing", "Cancelled"],
  Processing: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

function price(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

async function responseBody(
  response: Response,
): Promise<Record<string, unknown>> {
  const body: unknown = await response.json().catch(() => null);
  return typeof body === "object" && body !== null
    ? (body as Record<string, unknown>)
    : {};
}

export function AdminOrderDetail({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [nextStatus, setNextStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          cache: "no-store",
        },
      );
      const body = await responseBody(response);
      if (
        !response.ok ||
        typeof body.order !== "object" ||
        body.order === null
      ) {
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Order could not be loaded.",
        );
      }
      const loaded = body.order as OrderDetails;
      setOrder(loaded);
      setNextStatus(loaded.status);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Order could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  async function saveStatus() {
    if (!order || nextStatus === order.status) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const body = await responseBody(response);
      if (!response.ok) {
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Order status could not be updated.",
        );
      }
      setMessage("Order status updated.");
      await loadOrder();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Order status could not be updated.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p className="py-12 text-center text-sm text-[#777164]">
        Loading order...
      </p>
    );
  }
  if (!order) {
    return (
      <p className="py-8 text-sm text-[#9a4135]" role="alert">
        {error || "Order not found."}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            className="text-sm font-medium text-[#80513a]"
            href="/admin/dashboard/orders"
          >
            Back to orders
          </Link>
          <h2 className="mt-2 text-2xl font-semibold text-[#51483d]">
            {order.orderNumber}
          </h2>
          <p className="mt-1 text-sm text-[#81776b]">
            Placed {new Date(order.createdAt).toLocaleString("en-IN")}
          </p>
        </div>
        <span className="rounded-full border border-[#dfd1bd] bg-[#faf7f0] px-3 py-1.5 text-sm text-[#704a2f]">
          {order.status}
        </span>
      </div>
      {error ? (
        <p className="text-sm text-[#9a4135]" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <output className="text-sm text-[#536e48]">{message}</output>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <section className="rounded-3xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
          <h3 className="font-semibold text-[#51483d]">Product snapshots</h3>
          <div className="mt-4 divide-y divide-[#eee7dc]">
            {order.items.map((item, index) => (
              <article
                className="flex items-center gap-4 py-4"
                key={`${item.product}-${index}`}
              >
                <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-[#eee6d9]">
                  {item.imageUrl ? (
                    <Image
                      alt={item.name}
                      fill
                      sizes="64px"
                      src={item.imageUrl}
                    />
                  ) : (
                    <span className="grid size-full place-items-center text-xs text-[#80634a]">
                      KB
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[#51483d]">{item.name}</p>
                  <p className="mt-1 text-xs text-[#81776b]">
                    Qty {item.quantity} · {price(item.price)} each
                  </p>
                </div>
                <strong className="text-sm text-[#51483d]">
                  {price(item.price * item.quantity)}
                </strong>
              </article>
            ))}
          </div>
          <div className="mt-4 space-y-3 border-t border-[#e9e3d8] pt-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{price(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery</span>
              <span>{price(order.deliveryCharge)}</span>
            </div>
            {order.discount > 0 ? (
              <div className="flex justify-between">
                <span>Discount</span>
                <span>-{price(order.discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-[#e9e3d8] pt-3 font-semibold">
              <span>Total</span>
              <span>{price(order.totalAmount)}</span>
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-3xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
            <h3 className="font-semibold text-[#51483d]">Customer</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-[#8e8578]">Name</dt>
                <dd>{order.customerSnapshot.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#8e8578]">Email</dt>
                <dd className="break-all">{order.customerSnapshot.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#8e8578]">Phone</dt>
                <dd>{order.customerSnapshot.phoneNumber}</dd>
              </div>
            </dl>
            <h4 className="mt-5 font-medium text-[#51483d]">
              Shipping address
            </h4>
            <address className="mt-2 text-sm leading-6 text-[#70685d] not-italic">
              <span className="block font-medium">
                {order.shippingAddress.label}
              </span>
              <span className="block">
                {order.shippingAddress.buildingStreet}
              </span>
              <span className="block">{order.shippingAddress.locality}</span>
              {order.shippingAddress.landmark ? (
                <span className="block">
                  Near {order.shippingAddress.landmark}
                </span>
              ) : null}
              <span className="block">
                {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                {order.shippingAddress.postalCode}
              </span>
            </address>
          </section>
          <section className="rounded-3xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
            <h3 className="font-semibold text-[#51483d]">
              Order and payment status
            </h3>
            <p className="mt-4 text-sm">
              Order status: <strong>{order.status}</strong>
            </p>
            <p className="mt-2 text-sm">
              Payment status: <strong>{order.paymentStatus}</strong>
            </p>
            <p className="mt-1 text-sm text-[#81776b]">
              Payment method: To be configured
            </p>
            <div className="mt-5 grid gap-3">
              <label className="grid gap-1.5 text-xs font-medium text-[#655c50]">
                Update order status
                <select
                  className="min-h-10 rounded-lg border border-[#e2d9cb] bg-white px-3 text-sm"
                  onChange={(event) => setNextStatus(event.target.value)}
                  value={nextStatus}
                >
                  {[
                    order.status,
                    ...(STATUS_TRANSITIONS[order.status] ?? STATUSES),
                  ].map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="min-h-10 rounded-lg border border-[#a45e3b] bg-[#a45e3b] px-4 text-sm font-medium text-white disabled:opacity-50"
                disabled={saving || nextStatus === order.status}
                onClick={() => void saveStatus()}
                type="button"
              >
                {saving ? "Saving..." : "Save status"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
