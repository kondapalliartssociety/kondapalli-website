import "server-only";

import { getAdminSession } from "@/lib/admin-session";
import { connectToDatabase } from "@/lib/db";
import { Admin } from "@/models/admin";

export async function requireAdmin(
  request?: Request,
  mutation = false,
): Promise<Response | null> {
  if (mutation && request) {
    const origin = request.headers.get("origin");
    if (origin && new URL(request.url).origin !== origin) {
      return Response.json(
        { error: "Invalid request origin." },
        { status: 403 },
      );
    }
  }

  const session = await getAdminSession();

  if (!session) {
    return Response.json(
      { error: "Admin authentication is required." },
      { status: 401 },
    );
  }

  await connectToDatabase();
  const admin = await Admin.findById(session.sub).select("_id").lean();

  if (!admin) {
    return Response.json(
      { error: "Admin authentication is required." },
      { status: 401 },
    );
  }

  return null;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export function serverError(message: string, error: unknown): Response {
  const errorType = error instanceof Error ? error.name : "Unknown error";
  console.error(`${message} (${errorType})`);
  return Response.json(
    { error: "The request could not be completed. Please try again." },
    { status: 500 },
  );
}
