import "server-only";

import { getCustomerSession } from "@/lib/customer-auth";

export function rejectCrossOriginMutation(request: Request): Response | null {
  const origin = request.headers.get("origin");
  if (origin && new URL(request.url).origin !== origin) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }
  return null;
}

export async function requireCustomer(
  request: Request,
  mutation = false,
): Promise<
  { customerId: string; profileComplete: boolean } | { response: Response }
> {
  if (mutation) {
    const denied = rejectCrossOriginMutation(request);
    if (denied) return { response: denied };
  }

  const session = await getCustomerSession();
  if (!session) {
    return {
      response: Response.json(
        { error: "Customer authentication is required." },
        { status: 401 },
      ),
    };
  }
  return {
    customerId: session.id,
    profileComplete: session.profileComplete,
  };
}

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export function customerServerError(message: string, error: unknown): Response {
  const errorType = error instanceof Error ? error.name : "Unknown error";
  console.error(`${message} (${errorType})`);
  return Response.json(
    { error: "The request could not be completed. Please try again." },
    { status: 500 },
  );
}

export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
