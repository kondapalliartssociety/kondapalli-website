import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CustomerProfileForm } from "@/components/storefront/customer-profile-form";
import { getCustomerSession } from "@/lib/customer-auth";
import { safeReturnTo } from "@/utils/safe-return-to";

export const metadata: Metadata = {
  title: "Complete your profile",
  description: "Add the required details to complete your customer profile.",
};

type PageProps = {
  searchParams: Promise<{ returnTo?: string }>;
};

export default function CompleteProfilePage({ searchParams }: PageProps) {
  return (
    <main className="store-page store-auth-page" id="main-content">
      <Suspense fallback={<ProfileLoading />}>
        <CompleteProfileContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CompleteProfileContent({ searchParams }: PageProps) {
  await connection();
  const search = await searchParams;
  const returnTo = safeReturnTo(search.returnTo);
  const customer = await getCustomerSession();
  if (!customer) {
    redirect(
      `/login?returnTo=${encodeURIComponent(`/complete-profile?returnTo=${returnTo}`)}`,
    );
  }
  if (customer.profileComplete) redirect(returnTo);

  return (
    <section className="store-auth-card">
      <p className="store-eyebrow">One last detail</p>
      <h1>Complete your profile</h1>
      <p className="store-auth-intro">
        Add your phone number so your account is ready for future orders.
      </p>
      <CustomerProfileForm
        completion
        email={customer.email}
        name={customer.name}
        phoneNumber={customer.phoneNumber}
        returnTo={returnTo}
      />
    </section>
  );
}

function ProfileLoading() {
  return (
    <output aria-label="Loading profile" className="store-loading">
      <span />
      <p>Preparing your profile...</p>
    </output>
  );
}
