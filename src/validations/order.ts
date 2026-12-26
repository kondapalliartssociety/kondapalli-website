import "server-only";

export type ShippingAddressInput = {
  label: string;
  buildingStreet: string;
  locality: string;
  city: string;
  state: string;
  postalCode: string;
  landmark: string;
};

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const transitions: Record<OrderStatus, OrderStatus[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Processing", "Cancelled"],
  Processing: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

function normalizedText(value: unknown, maximum: number): string | null {
  if (typeof value !== "string") return null;
  const result = value.trim().replace(/\s+/g, " ");
  if (
    result.length > maximum ||
    result.split("").some((c) => c.charCodeAt(0) < 32)
  ) {
    return null;
  }
  return result;
}

export function parseShippingAddress(
  value: unknown,
): ShippingAddressInput | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const input = value as Record<string, unknown>;
  const label = normalizedText(input.label ?? "Home", 40);
  const buildingStreet = normalizedText(input.buildingStreet, 160);
  const locality = normalizedText(input.locality, 120);
  const city = normalizedText(input.city, 80);
  const state = normalizedText(input.state, 80);
  const postalCode = normalizedText(input.postalCode, 6);
  const landmark = normalizedText(input.landmark ?? "", 120);
  if (
    !label ||
    !buildingStreet ||
    buildingStreet.length < 3 ||
    !locality ||
    locality.length < 2 ||
    !city ||
    city.length < 2 ||
    !state ||
    state.length < 2 ||
    !postalCode ||
    !/^\d{6}$/.test(postalCode) ||
    landmark === null
  ) {
    return null;
  }
  return { label, buildingStreet, locality, city, state, postalCode, landmark };
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === "string" && ORDER_STATUSES.includes(value as OrderStatus)
  );
}

export function canTransitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus,
): boolean {
  return transitions[current].includes(next);
}
