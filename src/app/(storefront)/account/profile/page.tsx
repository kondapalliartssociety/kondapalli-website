import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CustomerProfileForm } from "@/components/storefront/customer-profile-form";
import { getCustomerSession } from "@/lib/customer-auth";

export const metadata: Metadata = {
  title: "Edit your profile",
  description: "Update your Kondapalli Bommalu profile information.",
};

export default function AccountProfilePage() {
  return (
    <main className="store-page store-auth-page" id="main-content">
      <Suspense fallback={<ProfileLoading />}>
        <AccountProfileContent />
      </Suspense>
    </main>
  );
}

async function AccountProfileContent() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/login?returnTo=%2Faccount%2Fprofile");
  if (!customer.profileComplete) {
    redirect("/complete-profile?returnTo=%2Faccount%2Fprofile");
  }

  return (
    <section className="store-auth-card">
      <p className="store-eyebrow">Your details</p>
      <h1>Edit profile</h1>
      <p className="store-auth-intro">
        Update the name and phone number saved to your account.
      </p>
      <CustomerProfileForm
        email={customer.email}
        name={customer.name}
        phoneNumber={customer.phoneNumber}
        returnTo="/account"
      />
      <Link className="store-account-back-link" href="/account">
        Back to account
      </Link>
    </section>
  );
}

function ProfileLoading() {
  return (
    <output aria-label="Loading profile" className="store-loading">
      <span />
      <p>Loading your profile...</p>
    </output>
  );
}
