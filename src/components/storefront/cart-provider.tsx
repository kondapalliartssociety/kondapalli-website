"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  CartItemInput,
  CartLine,
  CartSummary,
  GuestCartStorage,
} from "@/types/cart";
import type { CustomerProfile } from "@/types/customer";

const GUEST_CART_KEY = "kondapalli_guest_cart_v1";
let memoryGuestCart: GuestCartStorage | null = null;

export type CartProductPreview = Omit<CartLine, "quantity">;

type CartContextValue = {
  cart: CartSummary;
  customer: CustomerProfile | null;
  ready: boolean;
  message: string;
  addItem: (product: CartProductPreview, quantity: number) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
};

const EMPTY_CART: CartSummary = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  total: 0,
  unavailableCount: 0,
  adjustedCount: 0,
};

const CartContext = createContext<CartContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCustomerProfile(value: unknown): value is CustomerProfile {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.email === "string" &&
    typeof value.phoneNumber === "string" &&
    typeof value.profileComplete === "boolean"
  );
}

function isCartItemInput(value: unknown): value is CartItemInput {
  return (
    isRecord(value) &&
    typeof value.productId === "string" &&
    /^[a-f\d]{24}$/i.test(value.productId) &&
    typeof value.quantity === "number" &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity >= 1 &&
    value.quantity <= 100
  );
}

function isCartItemInputs(value: unknown): value is CartItemInput[] {
  return Array.isArray(value) && value.every(isCartItemInput);
}

function isCartSummary(value: unknown): value is CartSummary {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        isRecord(item) &&
        typeof item.productId === "string" &&
        typeof item.name === "string" &&
        typeof item.slug === "string" &&
        (typeof item.imageUrl === "string" || item.imageUrl === null) &&
        typeof item.categoryName === "string" &&
        typeof item.categorySlug === "string" &&
        typeof item.price === "number" &&
        (typeof item.originalPrice === "number" ||
          item.originalPrice === null) &&
        typeof item.quantity === "number" &&
        Number.isSafeInteger(item.quantity) &&
        typeof item.stock === "number" &&
        Number.isSafeInteger(item.stock),
    ) &&
    typeof value.itemCount === "number" &&
    Number.isSafeInteger(value.itemCount) &&
    typeof value.subtotal === "number" &&
    Number.isFinite(value.subtotal) &&
    typeof value.total === "number" &&
    Number.isFinite(value.total) &&
    typeof value.unavailableCount === "number" &&
    Number.isSafeInteger(value.unavailableCount) &&
    typeof value.adjustedCount === "number" &&
    Number.isSafeInteger(value.adjustedCount)
  );
}

function createMergeId(): string {
  return crypto.randomUUID();
}

function readGuestCart(): GuestCartStorage | null {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return memoryGuestCart;
    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      parsed.version !== 1 ||
      typeof parsed.mergeId !== "string" ||
      !Array.isArray(parsed.items) ||
      parsed.items.length > 50
    ) {
      return null;
    }
    const items: CartItemInput[] = [];
    for (const item of parsed.items) {
      if (!isCartItemInput(item)) {
        return null;
      }
      items.push({
        productId: item.productId.toLowerCase(),
        quantity: item.quantity,
      });
    }
    return {
      version: 1,
      mergeId: parsed.mergeId,
      items,
    };
  } catch {
    return memoryGuestCart;
  }
}

function writeGuestCart(cart: GuestCartStorage): boolean {
  memoryGuestCart = cart;
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
    return true;
  } catch {
    return false;
  }
}

function removeGuestCart(): boolean {
  memoryGuestCart = null;
  try {
    localStorage.removeItem(GUEST_CART_KEY);
    return true;
  } catch {
    return false;
  }
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const body: unknown = await response.json().catch(() => null);
  return isRecord(body) ? body : {};
}

function responseError(body: Record<string, unknown>, fallback: string): Error {
  return new Error(typeof body.error === "string" ? body.error : fallback);
}

function withItem(
  cart: CartSummary,
  product: CartProductPreview,
  quantity: number,
): CartSummary {
  const existing = cart.items.find(
    (item) => item.productId === product.productId,
  );
  const nextLine = {
    ...product,
    quantity: (existing?.quantity ?? 0) + quantity,
  };
  const items = existing
    ? cart.items.map((item) =>
        item.productId === product.productId ? nextLine : item,
      )
    : [...cart.items, nextLine];
  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  return {
    ...cart,
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    subtotal,
    total: subtotal,
  };
}

function withQuantity(
  cart: CartSummary,
  productId: string,
  quantity: number,
): CartSummary {
  const items = cart.items.map((item) =>
    item.productId === productId ? { ...item, quantity } : item,
  );
  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  return {
    ...cart,
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    subtotal,
    total: subtotal,
  };
}

function withoutItem(cart: CartSummary, productId: string): CartSummary {
  const items = cart.items.filter((item) => item.productId !== productId);
  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  return {
    ...cart,
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    subtotal,
    total: subtotal,
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");

  const refreshSession = useCallback(async () => {
    const response = await fetch("/api/customer/session", {
      cache: "no-store",
    });
    const sessionBody = await readJson(response);
    if (!response.ok) {
      throw responseError(sessionBody, "Could not check your account.");
    }
    const activeCustomer =
      sessionBody.customer === null
        ? null
        : isCustomerProfile(sessionBody.customer)
          ? sessionBody.customer
          : null;
    if (sessionBody.customer !== null && !activeCustomer) {
      throw new Error("The customer session response was invalid.");
    }
    setCustomer(activeCustomer);

    if (activeCustomer) {
      const guest = readGuestCart();
      if (guest?.items.length) {
        const mergeResponse = await fetch("/api/customer/cart/merge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(guest),
        });
        const mergeBody = await readJson(mergeResponse);
        if (mergeResponse.ok && isCartSummary(mergeBody.cart)) {
          setCart(mergeBody.cart);
          if (!removeGuestCart()) {
            setMessage(
              "Your bag was merged, but this browser could not clear its saved copy.",
            );
          }
          const mergedCart = mergeBody.cart;
          if (mergedCart.adjustedCount > 0) {
            setMessage(
              "Some cart quantities were adjusted to match current stock.",
            );
          } else if (mergedCart.unavailableCount > 0) {
            setMessage("Unavailable items were removed from your saved bag.");
          }
          setReady(true);
          return;
        }
        setMessage(
          typeof mergeBody.error === "string"
            ? mergeBody.error
            : "Your saved cart could not be merged yet.",
        );
      }
      const cartResponse = await fetch("/api/customer/cart", {
        cache: "no-store",
      });
      const cartBody = await readJson(cartResponse);
      if (!cartResponse.ok || !isCartSummary(cartBody.cart)) {
        throw responseError(cartBody, "Could not load your shopping bag.");
      }
      setCart(cartBody.cart);
    } else {
      const guest = readGuestCart();
      if (!guest) {
        if (!removeGuestCart()) {
          setMessage(
            "Browser storage is unavailable; your bag is available for this session only.",
          );
        }
        setCart(EMPTY_CART);
      } else {
        const validationResponse = await fetch("/api/customer/cart/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: guest.items }),
        });
        const validationBody = await readJson(validationResponse);
        if (!validationResponse.ok || !isCartSummary(validationBody.cart)) {
          throw responseError(
            validationBody,
            "Could not check your saved shopping bag.",
          );
        }
        setCart(validationBody.cart);
        if (isCartItemInputs(validationBody.availableItems)) {
          const availableItems = validationBody.availableItems;
          if (JSON.stringify(availableItems) !== JSON.stringify(guest.items)) {
            const saved = writeGuestCart({
              ...guest,
              mergeId: createMergeId(),
              items: availableItems,
            });
            if (!saved) {
              setMessage(
                "Browser storage is unavailable; your bag is available for this session only.",
              );
            }
          }
        }
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    void refreshSession().catch((error: unknown) => {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not load your shopping bag.",
      );
      setReady(true);
    });
  }, [refreshSession]);

  const refreshCustomerCart = useCallback(async () => {
    const response = await fetch("/api/customer/cart", { cache: "no-store" });
    const body = await readJson(response);
    if (!response.ok || !isCartSummary(body.cart)) {
      throw responseError(body, "Could not refresh your shopping bag.");
    }
    setCart(body.cart);
  }, []);

  const refreshGuestCart = useCallback(async (guest: GuestCartStorage) => {
    const response = await fetch("/api/customer/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: guest.items }),
    });
    const body = await readJson(response);
    if (!response.ok || !isCartSummary(body.cart)) {
      throw responseError(body, "Could not check product availability.");
    }
    setCart(body.cart);
    if (isCartItemInputs(body.availableItems)) {
      const availableItems = body.availableItems;
      if (JSON.stringify(availableItems) !== JSON.stringify(guest.items)) {
        const saved = writeGuestCart({
          ...guest,
          mergeId: createMergeId(),
          items: availableItems,
        });
        if (!saved) {
          setMessage(
            "Browser storage is unavailable; your bag is available for this session only.",
          );
        }
      }
    }
  }, []);

  const addItem = useCallback(
    async (product: CartProductPreview, quantity: number) => {
      if (!ready) {
        setMessage("Your shopping bag is still loading. Please try again.");
        return;
      }
      setMessage("");
      setCart((current) => withItem(current, product, quantity));
      let persistedForGuest = true;
      try {
        if (customer) {
          const response = await fetch("/api/customer/cart/items", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId: product.productId, quantity }),
          });
          const body = await readJson(response);
          if (!response.ok || !isCartSummary(body.cart)) {
            throw responseError(body, "This product could not be added.");
          }
          setCart(body.cart);
        } else {
          const current = readGuestCart() ?? {
            version: 1 as const,
            mergeId: createMergeId(),
            items: [],
          };
          const quantities = new Map(
            current.items.map((item) => [item.productId, item.quantity]),
          );
          quantities.set(
            product.productId,
            (quantities.get(product.productId) ?? 0) + quantity,
          );
          const next: GuestCartStorage = {
            version: 1,
            mergeId: createMergeId(),
            items: [...quantities].map(([productId, itemQuantity]) => ({
              productId,
              quantity: itemQuantity,
            })),
          };
          if (next.items.some((item) => item.quantity > 100)) {
            throw new Error("The maximum quantity for an item is 100.");
          }
          persistedForGuest = writeGuestCart(next);
          await refreshGuestCart(next);
        }
        setMessage(
          customer || persistedForGuest
            ? `${product.name} added to your bag.`
            : `${product.name} added for this session; browser storage is unavailable.`,
        );
      } catch (error) {
        if (customer) {
          try {
            await refreshCustomerCart();
          } catch {
            setMessage(
              "The item could not be added and your saved bag could not be refreshed.",
            );
            return;
          }
        } else {
          const stored = readGuestCart();
          if (stored) {
            try {
              await refreshGuestCart(stored);
            } catch {
              setMessage(
                "The item could not be added and product availability could not be refreshed.",
              );
              return;
            }
          }
        }
        setMessage(
          error instanceof Error
            ? error.message
            : "This product could not be added.",
        );
      }
    },
    [customer, ready, refreshCustomerCart, refreshGuestCart],
  );

  const setQuantity = useCallback(
    async (productId: string, quantity: number) => {
      setMessage("");
      setCart((current) => withQuantity(current, productId, quantity));
      let persistedForGuest = true;
      try {
        if (customer) {
          const response = await fetch(
            `/api/customer/cart/items/${encodeURIComponent(productId)}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ quantity }),
            },
          );
          const body = await readJson(response);
          if (!response.ok || !isCartSummary(body.cart)) {
            throw responseError(body, "The quantity could not be updated.");
          }
          setCart(body.cart);
        } else {
          const guest = readGuestCart();
          if (!guest) throw new Error("Your saved shopping bag is empty.");
          const next = {
            ...guest,
            mergeId: createMergeId(),
            items: guest.items.map((item) =>
              item.productId === productId ? { ...item, quantity } : item,
            ),
          };
          persistedForGuest = writeGuestCart(next);
          await refreshGuestCart(next);
        }
        if (!customer && !persistedForGuest) {
          setMessage(
            "Quantity updated for this session; browser storage is unavailable.",
          );
        }
      } catch (error) {
        if (customer) {
          try {
            await refreshCustomerCart();
          } catch {
            setMessage(
              "The quantity could not be updated and your saved bag could not be refreshed.",
            );
            return;
          }
        } else {
          const stored = readGuestCart();
          if (stored) {
            try {
              await refreshGuestCart(stored);
            } catch {
              setMessage(
                "The quantity could not be updated and product availability could not be refreshed.",
              );
              return;
            }
          }
        }
        setMessage(
          error instanceof Error
            ? error.message
            : "The quantity could not be updated.",
        );
      }
    },
    [customer, refreshCustomerCart, refreshGuestCart],
  );

  const removeItem = useCallback(
    async (productId: string) => {
      setMessage("");
      setCart((current) => withoutItem(current, productId));
      let persistedForGuest = true;
      try {
        if (customer) {
          const response = await fetch(
            `/api/customer/cart/items/${encodeURIComponent(productId)}`,
            { method: "DELETE" },
          );
          const body = await readJson(response);
          if (!response.ok || !isCartSummary(body.cart)) {
            throw responseError(body, "The item could not be removed.");
          }
          setCart(body.cart);
        } else {
          const guest = readGuestCart();
          if (!guest) return;
          const next = {
            ...guest,
            mergeId: createMergeId(),
            items: guest.items.filter((item) => item.productId !== productId),
          };
          persistedForGuest = writeGuestCart(next);
          await refreshGuestCart(next);
        }
        setMessage(
          customer || persistedForGuest
            ? "Item removed from your bag."
            : "Item removed for this session; browser storage is unavailable.",
        );
      } catch (error) {
        if (customer) {
          try {
            await refreshCustomerCart();
          } catch {
            setMessage(
              "The item could not be removed and your saved bag could not be refreshed.",
            );
            return;
          }
        } else {
          const stored = readGuestCart();
          if (stored) {
            try {
              await refreshGuestCart(stored);
            } catch {
              setMessage(
                "The item could not be removed and product availability could not be refreshed.",
              );
              return;
            }
          }
        }
        setMessage(
          error instanceof Error
            ? error.message
            : "The item could not be removed.",
        );
      }
    },
    [customer, refreshCustomerCart, refreshGuestCart],
  );

  const logout = useCallback(async () => {
    const response = await fetch("/api/customer/logout", { method: "POST" });
    if (!response.ok) throw new Error("Could not sign out. Please try again.");
    setCustomer(null);
    setCart(EMPTY_CART);
    setMessage("You have signed out.");
  }, []);

  const value = useMemo(
    () => ({
      cart,
      customer,
      ready,
      message,
      addItem,
      setQuantity,
      removeItem,
      refreshSession,
      logout,
    }),
    [
      cart,
      customer,
      ready,
      message,
      addItem,
      setQuantity,
      removeItem,
      refreshSession,
      logout,
    ],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) {
    throw new Error("useCart must be used inside CartProvider.");
  }
  return value;
}
