import "server-only";

export const ENQUIRY_STATUSES = [
  "New",
  "In progress",
  "Waiting for customer",
  "Resolved",
] as const;

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export type NewEnquiryInput = {
  subject: string;
  message: string;
};

function cleanText(value: unknown, maximum: number): string | null {
  if (typeof value !== "string") return null;
  const result = value.trim().replace(/\s+/g, " ");
  if (
    result.length > maximum ||
    result.split("").some((character) => character.charCodeAt(0) < 32)
  ) {
    return null;
  }
  return result;
}

function hasUnsupportedControlCharacter(value: string): boolean {
  return value.split("").some((character) => {
    const code = character.charCodeAt(0);
    return (code < 32 && code !== 9 && code !== 10) || code === 127;
  });
}

export function parseNewEnquiry(value: unknown): NewEnquiryInput | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const input = value as Record<string, unknown>;
  const subject = cleanText(input.subject, 120);
  const message =
    typeof input.message === "string"
      ? input.message
          .replace(/\r\n?/g, "\n")
          .replace(/[^\S\n]+/g, " ")
          .replace(/\n{3,}/g, "\n\n")
          .trim()
      : null;
  if (
    !subject ||
    subject.length < 3 ||
    !message ||
    message.length < 5 ||
    message.length > 2000 ||
    hasUnsupportedControlCharacter(message)
  ) {
    return null;
  }
  return { subject, message };
}

export function parseEnquiryMessage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const message = value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return message.length >= 1 &&
    message.length <= 2000 &&
    !hasUnsupportedControlCharacter(message)
    ? message
    : null;
}

export function isEnquiryStatus(value: unknown): value is EnquiryStatus {
  return (
    typeof value === "string" &&
    ENQUIRY_STATUSES.includes(value as EnquiryStatus)
  );
}
