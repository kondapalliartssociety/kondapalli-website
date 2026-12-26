import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCustomerSession } from "@/lib/customer-auth";
import { findCustomerOrder } from "@/lib/orders";
import { formatStorePrice } from "@/utils/storefront";

export const metadata: Metadata = {
  title: "Order confirmed",
  description: "Your Kondapalli Bommalu order has been placed.",
};

type PageProps = { params: Promise<{ id: string }> };

export default function OrderConfirmationPage({ params }: PageProps) {
  return (
    <main className="store-page store-order-confirmation" id="main-content">
      <Suspense fallback={<ConfirmationLoading />}>
        <OrderConfirmationContent params={params} />
      </Suspense>
    </main>
  );
}

async function OrderConfirmationContent({ params }: PageProps) {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/login?returnTo=%2Faccount%2Forders");
  const { id } = await params;
  const order = await findCustomerOrder(customer.id, id);
  if (!order) notFound();

  return (
    <>
      <p className="store-eyebrow">Order received</p>
      <h1>Thank you, {order.customerSnapshot.name}</h1>
      <p className="store-confirmation-intro">
        Your order <strong>{order.orderNumber}</strong> has been placed
        successfully. Payment configuration will be decided later; no payment
        has been collected.
      </p>
      <section className="store-order-detail-card">
        {order.items.map((item, index) => (
          <article
            className="store-order-product"
            key={`${String(item.product)}-${index}`}
          >
            <div className="store-order-product-image">
              {item.imageUrl ? (
                <Image alt={item.name} fill sizes="88px" src={item.imageUrl} />
              ) : (
                <span aria-hidden="true">KB</span>
              )}
            </div>
            <div>
              <h3>{item.name}</h3>
              <p>Quantity {item.quantity}</p>
            </div>
            <strong>{formatStorePrice(item.price * item.quantity)}</strong>
          </article>
        ))}
        <div className="store-order-charges">
          <div>
            <span>Total</span>
            <strong>{formatStorePrice(order.totalAmount)}</strong>
          </div>
          <div>
            <span>Order status</span>
            <span>{order.status}</span>
          </div>
          <div>
            <span>Payment status</span>
            <span>{order.paymentStatus}</span>
          </div>
        </div>
      </section>
      <div className="store-confirmation-actions">
        <Link
          className="store-secondary-button"
          href={`/account/orders/${order._id}`}
        >
          View order details
        </Link>
        <Link className="store-text-link" href="/products">
          Continue shopping
        </Link>
      </div>
    </>
  );
}

function ConfirmationLoading() {
  return (
    <output aria-label="Loading order confirmation" className="store-loading">
      <span />
      <p>Loading your order confirmation...</p>
    </output>
  );
}
