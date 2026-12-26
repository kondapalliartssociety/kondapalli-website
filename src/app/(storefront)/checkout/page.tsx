import type { Types } from "mongoose";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/storefront/checkout-form";
import { getCustomerSession } from "@/lib/customer-auth";
import { getCustomerCart } from "@/lib/customer-cart";
import { connectToDatabase } from "@/lib/db";
import { Customer } from "@/models/customer";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review your order and delivery details.",
};

export default function CheckoutPage() {
  return (
    <main className="store-page store-checkout-page" id="main-content">
      <Suspense fallback={<CheckoutLoading />}>
        <CheckoutContent />
      </Suspense>
    </main>
  );
}

async function CheckoutContent() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/login?returnTo=%2Fcheckout");
  if (!customer.profileComplete) {
    redirect("/complete-profile?returnTo=%2Fcheckout");
  }

  await connectToDatabase();
  const [cart, addressOwner] = await Promise.all([
    getCustomerCart(customer.id),
    Customer.findById(customer.id).select("shippingAddresses").lean<{
      shippingAddresses: {
        _id: Types.ObjectId;
        label: string;
        buildingStreet: string;
        locality: string;
        city: string;
        state: string;
        postalCode: string;
        landmark: string;
      }[];
    } | null>(),
  ]);
  const addresses = (addressOwner?.shippingAddresses ?? []).map((address) => ({
    id: String(address._id),
    label: address.label,
    buildingStreet: address.buildingStreet,
    locality: address.locality,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    landmark: address.landmark ?? "",
  }));
  return (
    <>
      <div className="store-page-heading">
        <p className="store-eyebrow">Almost yours</p>
        <h1>Checkout</h1>
      </div>
      <CheckoutForm addresses={addresses} cart={cart} customer={customer} />
    </>
  );
}

function CheckoutLoading() {
  return (
    <output aria-label="Preparing checkout" className="store-loading">
      <span />
      <p>Preparing checkout...</p>
    </output>
  );
}
