import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_DURATION_SECONDS,
  createAdminSessionToken,
} from "@/lib/admin-session";
import { connectToDatabase } from "@/lib/db";
import { Admin } from "@/models/admin";
import { parseAdminCredentials } from "@/validations/admin-credentials";

export async function POST(request: Request): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Enter a valid email and password." },
      { status: 400 },
    );
  }

  const credentials = parseAdminCredentials(body);
  if (!credentials) {
    return Response.json(
      { error: "Enter a valid email and password." },
      { status: 400 },
    );
  }

  try {
    await connectToDatabase();
    const admin = await Admin.findById("admin").select("+passwordHash");
    const passwordMatches = admin
      ? await bcrypt.compare(credentials.password, admin.passwordHash)
      : false;

    if (!admin || admin.email !== credentials.email || !passwordMatches) {
      return Response.json(
        { error: "The email or password is incorrect." },
        { status: 401 },
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(ADMIN_SESSION_COOKIE, createAdminSessionToken(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: ADMIN_SESSION_DURATION_SECONDS,
    });

    return Response.json({ redirectTo: "/admin/dashboard" });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error(`Admin login failed (${errorType})`);
    return Response.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 503 },
    );
  }
}
