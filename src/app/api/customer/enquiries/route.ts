import { connection } from "next/server";
import {
  customerServerError,
  readJson,
  requireCustomer,
} from "@/lib/customer-api";
import { connectToDatabase } from "@/lib/db";
import { Customer } from "@/models/customer";
import { Enquiry } from "@/models/enquiry";
import { parseNewEnquiry } from "@/validations/enquiry";

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    const access = await requireCustomer(request);
    if ("response" in access) return access.response;
    await connectToDatabase();
    const enquiries = await Enquiry.find({ customer: access.customerId })
      .sort({ updatedAt: -1 })
      .select("subject status messages createdAt updatedAt")
      .lean();
    return Response.json({ enquiries });
  } catch (error) {
    return customerServerError("Customer enquiry listing failed", error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const access = await requireCustomer(request, true);
    if ("response" in access) return access.response;
    const input = parseNewEnquiry(await readJson(request));
    if (!input) {
      return Response.json(
        { error: "Enter a subject and message for your enquiry." },
        { status: 400 },
      );
    }
    await connectToDatabase();
    const customer = await Customer.findById(access.customerId)
      .select("name email")
      .lean();
    if (!customer) {
      return Response.json(
        { error: "Customer account could not be found." },
        { status: 404 },
      );
    }
    const enquiry = await Enquiry.create({
      customer: access.customerId,
      customerName: customer.name,
      customerEmail: customer.email,
      subject: input.subject,
      status: "New",
      messages: [
        {
          sender: "customer",
          senderName: customer.name,
          message: input.message,
        },
      ],
    });
    return Response.json({ enquiryId: String(enquiry._id) }, { status: 201 });
  } catch (error) {
    return customerServerError("Customer enquiry creation failed", error);
  }
}
