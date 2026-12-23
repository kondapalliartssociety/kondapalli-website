import { connection } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";

export async function GET(): Promise<Response> {
  await connection();
  try {
    return Response.json({ customer: await getCustomerSession() });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error(`Reading customer session failed (${errorType})`);
    return Response.json(
      { error: "The session could not be checked. Please try again." },
      { status: 500 },
    );
  }
}
