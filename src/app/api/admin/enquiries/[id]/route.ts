import { Types } from "mongoose";
import { connection } from "next/server";
import { isRecord, requireAdmin, serverError } from "@/lib/admin-api";
import { Enquiry } from "@/models/enquiry";
import { isEnquiryStatus, parseEnquiryMessage } from "@/validations/enquiry";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  await connection();
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    const enquiry = await Enquiry.findById(id).lean();
    if (!enquiry) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return Response.json({ enquiry });
  } catch (error) {
    return serverError("Enquiry lookup failed", error);
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const denied = await requireAdmin(request, true);
    if (denied) return denied;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body) || !isEnquiryStatus(body.status)) {
      return Response.json(
        { error: "Choose a valid enquiry status." },
        { status: 400 },
      );
    }
    const enquiry = await Enquiry.findByIdAndUpdate(
      id,
      { $set: { status: body.status } },
      { new: true, runValidators: true },
    ).lean();
    if (!enquiry) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return Response.json({ enquiry });
  } catch (error) {
    return serverError("Enquiry status update failed", error);
  }
}

export async function POST(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const denied = await requireAdmin(request, true);
    if (denied) return denied;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    const body: unknown = await request.json().catch(() => null);
    const message =
      isRecord(body) && "message" in body
        ? parseEnquiryMessage(body.message)
        : null;
    if (!message) {
      return Response.json(
        { error: "Enter a message of up to 2,000 characters." },
        { status: 400 },
      );
    }
    const enquiry = await Enquiry.findByIdAndUpdate(
      id,
      {
        $push: {
          messages: {
            sender: "admin",
            senderName: "Kondapalli support",
            message,
          },
        },
        $set: { status: "Waiting for customer" },
      },
      { new: true, runValidators: true },
    ).lean();
    if (!enquiry) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return Response.json({ enquiry });
  } catch (error) {
    return serverError("Enquiry reply failed", error);
  }
}
