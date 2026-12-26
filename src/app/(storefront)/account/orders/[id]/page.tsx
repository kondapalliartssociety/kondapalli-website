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
  title: "Order details",
  description: "View your order and delivery details.",
};

type PageProps = { params: Promise<{ id: string }> };

export default function CustomerOrderDetailPage({ params }: PageProps) {
  return (
    <main className="store-page store-order-page" id="main-content">
      <Suspense fallback={<OrderLoading />}>
        <CustomerOrderDetailContent params={params} />
      </Suspense>
    </main>
  );
}

async function CustomerOrderDetailContent({ params }: PageProps) {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/login?returnTo=%2Faccount%2Forders");
  if (!customer.profileComplete) {
    redirect("/complete-profile?returnTo=%2Faccount%2Forders");
  }
  const { id } = await params;
  const order = await findCustomerOrder(customer.id, id);
  if (!order) notFound();

  return (
    <>
      <Link className="store-order-back" href="/account/orders">
        Back to order history
      </Link>
      <div className="store-page-heading">
        <p className="store-eyebrow">Order details</p>
        <h1>{order.orderNumber}</h1>
        <p>
          Placed{" "}
          {new Date(order.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>
      <div className="store-order-detail-layout">
        <section className="store-order-detail-card">
          <div className="store-order-detail-heading">
            <h2>Items</h2>
            <span className="store-order-status">{order.status}</span>
          </div>
          {order.items.map((item, index) => (
            <article
              className="store-order-product"
              key={`${String(item.product)}-${index}`}
            >
              <div className="store-order-product-image">
                {item.imageUrl ? (
                  <Image
                    alt={item.name}
                    fill
                    sizes="88px"
                    src={item.imageUrl}
                  />
                ) : (
                  <span aria-hidden="true">KB</span>
                )}
              </div>
              <div>
                <h3>{item.name}</h3>
                <p>
                  Quantity {item.quantity} · {formatStorePrice(item.price)} each
                </p>
              </div>
              <strong>{formatStorePrice(item.price * item.quantity)}</strong>
            </article>
          ))}
          <div className="store-order-charges">
            <div>
              <span>Subtotal</span>
              <span>{formatStorePrice(order.subtotal)}</span>
            </div>
            <div>
              <span>Delivery</span>
              <span>
                {order.deliveryCharge === 0
                  ? "Free"
                  : formatStorePrice(order.deliveryCharge)}
              </span>
            </div>
            {order.discount > 0 ? (
              <div>
                <span>Discount</span>
                <span>-{formatStorePrice(order.discount)}</span>
              </div>
            ) : null}
            <div className="store-order-grand-total">
              <span>Total</span>
              <span>{formatStorePrice(order.totalAmount)}</span>
            </div>
          </div>
        </section>
        <aside className="store-order-detail-card">
          <h2>Delivery address</h2>
          <address className="store-order-address">
            <strong>{order.customerSnapshot.name}</strong>
            <span>{order.shippingAddress.buildingStreet}</span>
            <span>{order.shippingAddress.locality}</span>
            {order.shippingAddress.landmark ? (
              <span>Near {order.shippingAddress.landmark}</span>
            ) : null}
            <span>
              {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
              {order.shippingAddress.postalCode}
            </span>
            <span>{order.customerSnapshot.phoneNumber}</span>
          </address>
          <div className="store-order-payment">
            <h3>Payment</h3>
            <p>Status: {order.paymentStatus}</p>
            <p>Method: To be configured</p>
          </div>
        </aside>
      </div>
    </>
  );
}

function OrderLoading() {
  return (
    <output aria-label="Loading order" className="store-loading">
      <span />
      <p>Loading order details...</p>
    </output>
  );
}
