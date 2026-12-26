import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CustomerEnquiryDetail } from "@/components/storefront/customer-enquiry-detail";
import { getCustomerSession } from "@/lib/customer-auth";

export const metadata: Metadata = {
  title: "Enquiry conversation",
  description: "Read and reply to your Kondapalli Bommalu enquiry.",
};

export default function CustomerEnquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="store-page" id="main-content">
      <Suspense fallback={<ContactLoading />}>
        <ContactConversation params={params} />
      </Suspense>
    </main>
  );
}

async function ContactConversation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const customer = await getCustomerSession();
  const { id } = await params;
  if (!customer) {
    redirect(`/login?returnTo=${encodeURIComponent(`/contact/${id}`)}`);
  }

  return (
    <>
      <div className="store-page-heading">
        <p className="store-eyebrow">Customer care</p>
        <h1>Enquiry conversation</h1>
      </div>
      <CustomerEnquiryDetail enquiryId={id} />
    </>
  );
}

function ContactLoading() {
  return (
    <output aria-label="Loading enquiry conversation" className="store-loading">
      <span />
      <p>Loading conversation...</p>
    </output>
  );
}
