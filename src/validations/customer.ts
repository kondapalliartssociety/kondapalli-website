import "server-only";

import type {
  CustomerProfileInput,
  CustomerRegistration,
} from "@/types/customer";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s().-]{8,24}$/;
const MAX_PASSWORD_BYTES = 72;

export type ValidationResult<T> =
  | { value: T; error: null }
  | { value: null; error: string };

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function isValidPhone(value: string): boolean {
  const phone = value.trim();
  const digits = phone.replace(/\D/g, "");
  return PHONE_PATTERN.test(phone) && digits.length >= 8 && digits.length <= 15;
}

export function parseProfileInput(
  value: unknown,
): ValidationResult<CustomerProfileInput> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { value: null, error: "Enter your name and phone number." };
  }

  const record = value as Record<string, unknown>;
  if (
    typeof record.name !== "string" ||
    typeof record.phoneNumber !== "string"
  ) {
    return { value: null, error: "Enter your name and phone number." };
  }

  const name = normalizeName(record.name);
  const phoneNumber = record.phoneNumber.trim();
  if (
    name.length < 2 ||
    name.length > 120 ||
    name.split("").some((character) => character.charCodeAt(0) < 32)
  ) {
    return {
      value: null,
      error: "Enter a name between 2 and 120 characters.",
    };
  }
  if (!isValidPhone(phoneNumber)) {
    return {
      value: null,
      error: "Enter a valid phone number with 8 to 15 digits.",
    };
  }
  return { value: { name, phoneNumber }, error: null };
}

export function parseRegistration(
  value: unknown,
): ValidationResult<CustomerRegistration> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {
      value: null,
      error: "Enter your name, email, phone number, and password.",
    };
  }

  const record = value as Record<string, unknown>;
  if (
    typeof record.name !== "string" ||
    typeof record.email !== "string" ||
    typeof record.phoneNumber !== "string" ||
    typeof record.password !== "string"
  ) {
    return {
      value: null,
      error: "Enter your name, email, phone number, and password.",
    };
  }

  const profile = parseProfileInput({
    name: record.name,
    phoneNumber: record.phoneNumber,
  });
  if (!profile.value) return profile;

  const email = normalizeEmail(record.email);
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { value: null, error: "Enter a valid email address." };
  }
  if (
    record.password.length < 10 ||
    Buffer.byteLength(record.password, "utf8") > MAX_PASSWORD_BYTES
  ) {
    return {
      value: null,
      error: "Use a password between 10 and 72 bytes.",
    };
  }

  return {
    value: { ...profile.value, email, password: record.password },
    error: null,
  };
}

export function parseLogin(
  value: unknown,
): ValidationResult<{ email: string; password: string }> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { value: null, error: "Enter a valid email and password." };
  }

  const record = value as Record<string, unknown>;
  if (typeof record.email !== "string" || typeof record.password !== "string") {
    return { value: null, error: "Enter a valid email and password." };
  }
  const email = normalizeEmail(record.email);
  if (
    email.length > 254 ||
    !EMAIL_PATTERN.test(email) ||
    record.password.length === 0 ||
    Buffer.byteLength(record.password, "utf8") > MAX_PASSWORD_BYTES
  ) {
    return { value: null, error: "Enter a valid email and password." };
  }
  return { value: { email, password: record.password }, error: null };
}
