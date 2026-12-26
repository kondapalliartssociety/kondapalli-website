import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCustomerSession } from "@/lib/customer-auth";
import { findCustomerOrders } from "@/lib/orders";
import { formatStorePrice } from "@/utils/storefront";

export const metadata: Metadata = {
  title: "Your orders",
  description: "View your Kondapalli Bommalu order history.",
};

export default function CustomerOrdersPage() {
  return (
    <main className="store-page store-order-page" id="main-content">
      <Suspense fallback={<OrdersLoading />}>
        <CustomerOrdersContent />
      </Suspense>
    </main>
  );
}

async function CustomerOrdersContent() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/login?returnTo=%2Faccount%2Forders");
  if (!customer.profileComplete) {
    redirect("/complete-profile?returnTo=%2Faccount%2Forders");
  }
  const orders = await findCustomerOrders(customer.id);

  return (
    <>
      <div className="store-page-heading">
        <p className="store-eyebrow">Your purchases</p>
        <h1>Order history</h1>
      </div>
      {orders.length === 0 ? (
        <section className="store-order-empty">
          <h2>No orders yet</h2>
          <p>Your orders will appear here after you complete checkout.</p>
          <Link className="store-secondary-button" href="/products">
            Explore the collection
          </Link>
        </section>
      ) : (
        <div className="store-order-list">
          {orders.map((order) => (
            <article className="store-order-list-card" key={String(order._id)}>
              <div className="store-order-list-heading">
                <div>
                  <p className="store-order-number">{order.orderNumber}</p>
                  <p>
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <span className="store-order-status">{order.status}</span>
              </div>
              <div className="store-order-list-footer">
                <span>
                  {order.items.length}{" "}
                  {order.items.length === 1 ? "item" : "items"}
                </span>
                <strong>{formatStorePrice(order.totalAmount)}</strong>
                <Link
                  aria-label={`View order ${order.orderNumber}`}
                  href={`/account/orders/${order._id}`}
                >
                  View order
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function OrdersLoading() {
  return (
    <output aria-label="Loading orders" className="store-loading">
      <span />
      <p>Loading your orders...</p>
    </output>
  );
}
