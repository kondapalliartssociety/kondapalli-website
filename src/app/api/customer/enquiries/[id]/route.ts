import { Types } from "mongoose";
import { connection } from "next/server";
import {
  customerServerError,
  readJson,
  requireCustomer,
} from "@/lib/customer-api";
import { connectToDatabase } from "@/lib/db";
import { Customer } from "@/models/customer";
import { Enquiry } from "@/models/enquiry";
import { parseEnquiryMessage } from "@/validations/enquiry";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  await connection();
  try {
    const access = await requireCustomer(request);
    if ("response" in access) return access.response;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    await connectToDatabase();
    const enquiry = await Enquiry.findOne({
      _id: id,
      customer: access.customerId,
    }).lean();
    if (!enquiry) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return Response.json({ enquiry });
  } catch (error) {
    return customerServerError("Customer enquiry lookup failed", error);
  }
}

export async function POST(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    const body = await readJson(request);
    const message =
      typeof body === "object" && body !== null && "message" in body
        ? parseEnquiryMessage(body.message)
        : null;
    if (!message) {
      return Response.json(
        { error: "Enter a message of up to 2,000 characters." },
        { status: 400 },
      );
    }
    await connectToDatabase();
    const profile = await Customer.findById(access.customerId)
      .select("name")
      .lean();
    if (!profile) {
      return Response.json(
        { error: "Customer account could not be found." },
        { status: 404 },
      );
    }
    const enquiry = await Enquiry.findOneAndUpdate(
      { _id: id, customer: access.customerId },
      {
        $push: {
          messages: {
            sender: "customer",
            senderName: profile.name,
            message,
          },
        },
        $set: { status: "New" },
      },
      { new: true, runValidators: true },
    ).lean();
    if (!enquiry) {
      return Response.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return Response.json({ enquiry });
  } catch (error) {
    return customerServerError("Customer enquiry reply failed", error);
  }
}
