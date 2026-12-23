import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CustomerAuthForm } from "@/components/storefront/customer-auth-form";
import { getCustomerSession } from "@/lib/customer-auth";
import { safeReturnTo } from "@/utils/safe-return-to";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Kondapalli Bommalu customer account.",
};

type PageProps = {
  searchParams: Promise<{ returnTo?: string; error?: string }>;
};

export default function LoginPage({ searchParams }: PageProps) {
  return (
    <main className="store-page store-auth-page" id="main-content">
      <Suspense fallback={<AuthLoading />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginContent({ searchParams }: PageProps) {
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
      mode="login"
      returnTo={returnTo}
    />
  );
}

function AuthLoading() {
  return (
    <output aria-label="Loading sign-in" className="store-loading">
      <span />
      <p>Preparing your account...</p>
    </output>
  );
}
