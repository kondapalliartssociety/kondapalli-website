import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CustomerEnquiries } from "@/components/storefront/customer-enquiries";
import { getCustomerSession } from "@/lib/customer-auth";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Send a message to Kondapalli Bommalu and view your replies.",
};

export default function ContactPage() {
  return (
    <main className="store-page" id="main-content">
      <Suspense fallback={<ContactLoading />}>
        <ContactContent />
      </Suspense>
    </main>
  );
}

async function ContactContent() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) {
    redirect("/login?returnTo=%2Fcontact");
  }

  return (
    <>
      <div className="store-page-heading">
        <p className="store-eyebrow">Customer care</p>
        <h1>Contact us</h1>
        <p>Send our team a message or follow up on a previous enquiry.</p>
      </div>
      <CustomerEnquiries />
    </>
  );
}

function ContactLoading() {
  return (
    <output aria-label="Loading contact page" className="store-loading">
      <span />
      <p>Loading customer care...</p>
    </output>
  );
}
