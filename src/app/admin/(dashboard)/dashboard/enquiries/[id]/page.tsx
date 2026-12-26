import { AdminEnquiryDetail } from "@/components/admin/admin-enquiries";

export default async function AdminEnquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminEnquiryDetail enquiryId={id} />;
}
