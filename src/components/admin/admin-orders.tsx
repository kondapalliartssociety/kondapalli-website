"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type AdminOrder = {
  _id: string;
  orderNumber: string;
  customerSnapshot: { name: string; email: string; phoneNumber: string };
  items: { quantity: number }[];
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
};

type Pagination = { page: number; pages: number; total: number };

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

export function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pages: 1,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
      search: appliedSearch,
      status,
    });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    try {
      const response = await fetch(`/api/admin/orders?${params}`, {
        cache: "no-store",
      });
      const body = await responseBody(response);
      if (!response.ok || !Array.isArray(body.orders)) {
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Orders could not be loaded.",
        );
      }
      setOrders(body.orders as AdminOrder[]);
      if (typeof body.pagination === "object" && body.pagination !== null) {
        const result = body.pagination as Record<string, unknown>;
        if (
          typeof result.page === "number" &&
          typeof result.pages === "number" &&
          typeof result.total === "number"
        ) {
          setPagination({
            page: result.page,
            pages: result.pages,
            total: result.total,
          });
        }
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Orders could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, appliedSearch, status, from, to]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
        <form
          className="grid gap-4 md:grid-cols-[minmax(220px,1fr)_180px_160px_160px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
        >
          <label className="grid gap-1.5 text-xs font-medium text-[#655c50]">
            Search orders
            <input
              className="min-h-10 rounded-lg border border-[#e2d9cb] bg-white px-3 text-sm"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Order number, customer, email, phone"
              value={search}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-[#655c50]">
            Status
            <select
              className="min-h-10 rounded-lg border border-[#e2d9cb] bg-white px-3 text-sm"
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
              value={status}
            >
              <option value="all">All statuses</option>
              {[
                "Pending",
                "Confirmed",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled",
              ].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-[#655c50]">
            From
            <input
              className="min-h-10 rounded-lg border border-[#e2d9cb] bg-white px-3 text-sm"
              onChange={(event) => {
                setPage(1);
                setFrom(event.target.value);
              }}
              type="date"
              value={from}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-[#655c50]">
            To
            <input
              className="min-h-10 rounded-lg border border-[#e2d9cb] bg-white px-3 text-sm"
              onChange={(event) => {
                setPage(1);
                setTo(event.target.value);
              }}
              type="date"
              value={to}
            />
          </label>
          <button
            className="min-h-10 self-end rounded-lg border border-[#a45e3b] bg-[#a45e3b] px-4 text-sm font-medium text-white"
            type="submit"
          >
            Search
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-3xl border border-[#e9e3d8] bg-[#fffdf8]">
        <div className="flex items-center justify-between border-b border-[#eee7dc] px-5 py-4">
          <h2 className="font-semibold text-[#51483d]">Orders</h2>
          <span className="text-xs text-[#8e8578]">
            {pagination.total} total
          </span>
        </div>
        {error ? (
          <p className="px-5 py-4 text-sm text-[#9a4135]" role="alert">
            {error}
          </p>
        ) : null}
        {loading ? (
          <p className="px-5 py-10 text-center text-sm text-[#777164]">
            Loading orders...
          </p>
        ) : orders.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-[#777164]">
            No orders match these filters.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-[#faf7f0] text-xs font-medium text-[#81776b]">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Order status</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee7dc]">
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td className="px-5 py-4 font-medium text-[#5b4534]">
                        {order.orderNumber}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#51483d]">
                          {order.customerSnapshot.name}
                        </p>
                        <p className="text-xs text-[#8e8578]">
                          {order.customerSnapshot.email}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-[#70685d]">
                        {new Date(order.createdAt).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-5 py-4">{price(order.totalAmount)}</td>
                      <td className="px-5 py-4">{order.status}</td>
                      <td className="px-5 py-4">{order.paymentStatus}</td>
                      <td className="px-5 py-4">
                        <Link
                          className="font-medium text-[#80513a]"
                          href={`/admin/dashboard/orders/${order._id}`}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-[#eee7dc] px-5 py-4 text-sm">
              <span className="text-[#81776b]">
                Page {pagination.page} of {Math.max(1, pagination.pages)}
              </span>
              <div className="flex gap-2">
                <button
                  className="rounded-lg border border-[#e2d9cb] px-3 py-2 text-[#625e54] disabled:opacity-50"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  type="button"
                >
                  Previous
                </button>
                <button
                  className="rounded-lg border border-[#e2d9cb] px-3 py-2 text-[#625e54] disabled:opacity-50"
                  disabled={page >= pagination.pages || loading}
                  onClick={() =>
                    setPage((current) =>
                      Math.min(pagination.pages, current + 1),
                    )
                  }
                  type="button"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
