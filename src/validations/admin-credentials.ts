import "server-only";

export type AdminCredentials = {
  email: string;
  password: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseAdminCredentials(value: unknown): AdminCredentials | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const record = value as Record<string, unknown>;
  if (typeof record.email !== "string" || typeof record.password !== "string") {
    return null;
  }

  const email = record.email.trim().toLowerCase();
  const password = record.password;

  if (
    email.length > 254 ||
    !EMAIL_PATTERN.test(email) ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return null;
  }

  return { email, password };
}
