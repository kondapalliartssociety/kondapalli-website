import "server-only";

import { customerServerError } from "@/lib/customer-api";
import { CartOperationError } from "@/lib/customer-cart";

export function cartErrorResponse(error: unknown): Response {
  if (error instanceof CartOperationError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  return customerServerError("Customer cart operation failed", error);
}
