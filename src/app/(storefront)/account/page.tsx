import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CustomerLogoutButton } from "@/components/storefront/customer-logout-button";
import { getCustomerSession } from "@/lib/customer-auth";

export const metadata: Metadata = {
  title: "Your account",
  description: "View your Kondapalli Bommalu account details.",
};

export default function AccountPage() {
  return (
    <main className="store-page store-account-page" id="main-content">
      <Suspense fallback={<AccountLoading />}>
        <AccountContent />
      </Suspense>
    </main>
  );
}

async function AccountContent() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/login?returnTo=%2Faccount");
  if (!customer.profileComplete) {
    redirect("/complete-profile?returnTo=%2Faccount");
  }

  return (
    <>
      <div className="store-page-heading">
        <p className="store-eyebrow">Your details</p>
        <h1>My account</h1>
        <p>Welcome, {customer.name}.</p>
      </div>
      <section
        aria-labelledby="account-details-heading"
        className="store-account-card"
      >
        <div className="store-account-card-heading">
          <h2 id="account-details-heading">Account information</h2>
          <Link className="store-text-link" href="/account/profile">
            Edit profile
          </Link>
        </div>
        <dl className="store-account-details">
          <div>
            <dt>Full name</dt>
            <dd>{customer.name}</dd>
          </div>
          <div>
            <dt>Email address</dt>
            <dd>{customer.email}</dd>
          </div>
          <div>
            <dt>Phone number</dt>
            <dd>{customer.phoneNumber}</dd>
          </div>
        </dl>
        <CustomerLogoutButton />
      </section>
      <section className="store-account-card store-account-orders-link">
        <div className="store-account-card-heading">
          <h2>Enquiries</h2>
          <Link className="store-text-link" href="/contact">
            Contact customer care
          </Link>
        </div>
      </section>
    </>
  );
}

function AccountLoading() {
  return (
    <output aria-label="Loading account" className="store-loading">
      <span />
      <p>Loading your account...</p>
    </output>
  );
}
