export type CartItemInput = {
  productId: string;
  quantity: number;
};

export type CartLine = {
  productId: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  categoryName: string;
  categorySlug: string;
  price: number;
  originalPrice: number | null;
  quantity: number;
  stock: number;
};

export type CartSummary = {
  items: CartLine[];
  itemCount: number;
  subtotal: number;
  total: number;
  unavailableCount: number;
  adjustedCount: number;
};

export type GuestCartStorage = {
  version: 1;
  mergeId: string;
  items: CartItemInput[];
};
