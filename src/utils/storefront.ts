export function formatStorePrice(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export function parsePage(value: string | string[] | undefined): number {
  if (typeof value !== "string" || !/^[1-9]\d{0,5}$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) ? page : 1;
}

export function parseQuery(
  value: string | string[] | undefined,
  maxLength = 100,
): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export function parseSlug(value: string | string[] | undefined): string {
  if (typeof value !== "string" || value.length > 80) return "";
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : "";
}
