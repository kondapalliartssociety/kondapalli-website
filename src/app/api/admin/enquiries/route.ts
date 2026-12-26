import { connection } from "next/server";
import { requireAdmin, serverError } from "@/lib/admin-api";
import { Enquiry } from "@/models/enquiry";
import { ENQUIRY_STATUSES, isEnquiryStatus } from "@/validations/enquiry";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const url = new URL(request.url);
    const page = Number(url.searchParams.get("page") ?? 1);
    const limit = Number(url.searchParams.get("limit") ?? 20);
    const search = (url.searchParams.get("search") ?? "").trim().slice(0, 100);
    const status = url.searchParams.get("status") ?? "all";
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 50 ||
      (status !== "all" && !isEnquiryStatus(status))
    ) {
      return Response.json(
        { error: "Invalid enquiry filters." },
        { status: 400 },
      );
    }
    const filter: Record<string, unknown> = {};
    if (status !== "all") filter.status = status;
    if (search) {
      const pattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { subject: pattern },
        { customerName: pattern },
        { customerEmail: pattern },
      ];
    }
    const [enquiries, total] = await Promise.all([
      Enquiry.find(filter)
        .select(
          "subject status customerName customerEmail messages createdAt updatedAt",
        )
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Enquiry.countDocuments(filter),
    ]);
    return Response.json({
      enquiries,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      statuses: ENQUIRY_STATUSES,
    });
  } catch (error) {
    return serverError("Enquiry listing failed", error);
  }
}
