import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CustomerAuthForm } from "@/components/storefront/customer-auth-form";
import { getCustomerSession } from "@/lib/customer-auth";
import { safeReturnTo } from "@/utils/safe-return-to";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a Kondapalli Bommalu customer account.",
};

type PageProps = {
  searchParams: Promise<{ returnTo?: string; error?: string }>;
};

export default function RegisterPage({ searchParams }: PageProps) {
  return (
    <main className="store-page store-auth-page" id="main-content">
      <Suspense fallback={<AuthLoading />}>
        <RegisterContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function RegisterContent({ searchParams }: PageProps) {
  await connection();
  const search = await searchParams;
  const returnTo = safeReturnTo(search.returnTo);
  const customer = await getCustomerSession();
  if (customer) {
    redirect(
      customer.profileComplete
        ? returnTo
        : `/complete-profile?returnTo=${encodeURIComponent(returnTo)}`,
    );
  }

  return (
    <CustomerAuthForm
      googleError={search.error}
      mode="register"
      returnTo={returnTo}
    />
  );
}

function AuthLoading() {
  return (
    <output aria-label="Loading registration" className="store-loading">
      <span />
      <p>Preparing your account...</p>
    </output>
  );
}
