import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin-session";

export async function POST(): Promise<Response> {
  (await cookies()).delete(ADMIN_SESSION_COOKIE);
  return new Response(null, {
    status: 303,
    headers: { Location: "/admin/login" },
  });
}
