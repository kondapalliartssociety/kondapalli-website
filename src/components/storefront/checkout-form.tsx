"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { useCart } from "@/components/storefront/cart-provider";
import type { CartSummary } from "@/types/cart";
import type { CustomerProfile } from "@/types/customer";
import { formatStorePrice } from "@/utils/storefront";

type CheckoutAddress = {
  id?: string;
  label: string;
  buildingStreet: string;
  locality: string;
  city: string;
  state: string;
  postalCode: string;
  landmark: string;
};

const EMPTY_ADDRESS: CheckoutAddress = {
  label: "Home",
  buildingStreet: "",
  locality: "",
  city: "",
  state: "",
  postalCode: "",
  landmark: "",
};

async function readResponse(
  response: Response,
): Promise<Record<string, unknown>> {
  const body: unknown = await response.json().catch(() => null);
  return typeof body === "object" && body !== null
    ? (body as Record<string, unknown>)
    : {};
}

export function CheckoutForm({
  addresses: initialAddresses,
  cart,
  customer,
}: {
  addresses: CheckoutAddress[];
  cart: CartSummary;
  customer: CustomerProfile;
}) {
  const router = useRouter();
  const { refreshSession } = useCart();
  const [addresses, setAddresses] = useState(initialAddresses);
  const [address, setAddress] = useState<CheckoutAddress>(
    initialAddresses[0] ?? EMPTY_ADDRESS,
  );
  const [selectedId, setSelectedId] = useState(initialAddresses[0]?.id ?? "");
  const [savingAddress, setSavingAddress] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const requestKey = useRef<string | null>(null);

  function updateAddress(field: keyof CheckoutAddress, value: string) {
    setAddress((current) => ({ ...current, [field]: value }));
  }

  async function saveAddress() {
    setError("");
    setSavingAddress(true);
    try {
      const response = await fetch(
        selectedId
          ? `/api/customer/addresses/${encodeURIComponent(selectedId)}`
          : "/api/customer/addresses",
        {
          method: selectedId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address }),
        },
      );
      const result = await readResponse(response);
      if (
        !response.ok ||
        typeof result.address !== "object" ||
        !result.address
      ) {
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Your address could not be saved.",
        );
      }
      const record = result.address as Record<string, unknown>;
      const saved: CheckoutAddress = {
        id: typeof record._id === "string" ? record._id : selectedId,
        label: String(record.label ?? "Home"),
        buildingStreet: String(record.buildingStreet ?? ""),
        locality: String(record.locality ?? ""),
        city: String(record.city ?? ""),
        state: String(record.state ?? ""),
        postalCode: String(record.postalCode ?? ""),
        landmark: String(record.landmark ?? ""),
      };
      setAddresses((current) => {
        const existing = current.some((item) => item.id === saved.id);
        return existing
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved];
      });
      setSelectedId(saved.id ?? "");
      setAddress(saved);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Your address could not be saved.",
      );
    } finally {
      setSavingAddress(false);
    }
  }

  async function deleteAddress() {
    if (!selectedId) return;
    setError("");
    setSavingAddress(true);
    try {
      const response = await fetch(
        `/api/customer/addresses/${encodeURIComponent(selectedId)}`,
        { method: "DELETE" },
      );
      const result = await readResponse(response);
      if (!response.ok) {
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "The address could not be deleted.",
        );
      }
      const remaining = addresses.filter((item) => item.id !== selectedId);
      setAddresses(remaining);
      setAddress(remaining[0] ?? EMPTY_ADDRESS);
      setSelectedId(remaining[0]?.id ?? "");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "The address could not be deleted.",
      );
    } finally {
      setSavingAddress(false);
    }
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    if (!requestKey.current) {
      const storageKey = `kondapalli_checkout_request_${customer.id}`;
      try {
        const previous = sessionStorage.getItem(storageKey);
        requestKey.current =
          previous &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
            previous,
          )
            ? previous
            : crypto.randomUUID();
        sessionStorage.setItem(storageKey, requestKey.current);
      } catch {
        requestKey.current = crypto.randomUUID();
      }
    }
    try {
      const response = await fetch("/api/customer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: {
            label: address.label,
            buildingStreet: address.buildingStreet,
            locality: address.locality,
            city: address.city,
            state: address.state,
            postalCode: address.postalCode,
            landmark: address.landmark,
          },
          idempotencyKey: requestKey.current,
        }),
      });
      const result = await readResponse(response);
      if (!response.ok || typeof result.orderId !== "string") {
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Your order could not be placed.",
        );
      }
      try {
        sessionStorage.removeItem(`kondapalli_checkout_request_${customer.id}`);
      } catch {
        requestKey.current = null;
      }
      void refreshSession().catch(() => {});
      router.replace(
        `/order-confirmation/${encodeURIComponent(result.orderId)}`,
      );
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Your order could not be placed.",
      );
      setSubmitting(false);
    }
  }

  if (cart.items.length === 0) {
    return (
      <section className="store-checkout-empty">
        <h2>Your shopping bag is empty</h2>
        <p>Add a handcrafted piece before starting checkout.</p>
        <Link className="store-secondary-button" href="/products">
          Explore the collection
        </Link>
      </section>
    );
  }

  return (
    <form className="store-checkout-layout" onSubmit={placeOrder}>
      <div className="store-checkout-main">
        <section
          className="store-checkout-card"
          aria-labelledby="contact-title"
        >
          <div className="store-checkout-section-heading">
            <span>01</span>
            <div>
              <h2 id="contact-title">Customer information</h2>
              <p>These details are saved to your customer profile.</p>
            </div>
          </div>
          <dl className="store-checkout-contact">
            <div>
              <dt>Full name</dt>
              <dd>{customer.name}</dd>
            </div>
            <div>
              <dt>Email address</dt>
              <dd>{customer.email}</dd>
            </div>
            <div>
              <dt>Phone number</dt>
              <dd>{customer.phoneNumber}</dd>
            </div>
          </dl>
          <Link className="store-text-link" href="/account/profile">
            Update customer information
          </Link>
        </section>

        <section
          className="store-checkout-card"
          aria-labelledby="address-title"
        >
          <div className="store-checkout-section-heading">
            <span>02</span>
            <div>
              <h2 id="address-title">Delivery address</h2>
              <p>Select a saved address or enter a new one.</p>
            </div>
          </div>
          {addresses.length > 0 ? (
            <fieldset className="store-saved-addresses">
              <legend>Saved addresses</legend>
              {addresses.map((saved) => (
                <label className="store-saved-address" key={saved.id}>
                  <input
                    checked={saved.id === selectedId}
                    name="savedAddress"
                    onChange={() => {
                      setSelectedId(saved.id ?? "");
                      setAddress(saved);
                    }}
                    type="radio"
                    value={saved.id}
                  />
                  <span>
                    <strong>{saved.label}</strong>
                    <span>
                      {saved.buildingStreet}, {saved.locality}, {saved.city},{" "}
                      {saved.state} {saved.postalCode}
                    </span>
                  </span>
                </label>
              ))}
              <button
                className="store-address-add"
                onClick={() => {
                  setSelectedId("");
                  setAddress(EMPTY_ADDRESS);
                }}
                type="button"
              >
                Add a new address
              </button>
              <button
                className="store-address-delete"
                disabled={!selectedId || savingAddress}
                onClick={() => void deleteAddress()}
                type="button"
              >
                Delete selected address
              </button>
            </fieldset>
          ) : null}
          <div className="store-checkout-address-fields">
            <label>
              <span>Address label</span>
              <input
                autoComplete="off"
                maxLength={40}
                onChange={(event) => updateAddress("label", event.target.value)}
                required
                value={address.label}
              />
            </label>
            <label className="store-address-wide">
              <span>House / building and street</span>
              <input
                autoComplete="address-line1"
                maxLength={160}
                onChange={(event) =>
                  updateAddress("buildingStreet", event.target.value)
                }
                required
                value={address.buildingStreet}
              />
            </label>
            <label>
              <span>Area / locality</span>
              <input
                autoComplete="address-level3"
                maxLength={120}
                onChange={(event) =>
                  updateAddress("locality", event.target.value)
                }
                required
                value={address.locality}
              />
            </label>
            <label>
              <span>City</span>
              <input
                autoComplete="address-level2"
                maxLength={80}
                onChange={(event) => updateAddress("city", event.target.value)}
                required
                value={address.city}
              />
            </label>
            <label>
              <span>State</span>
              <input
                autoComplete="address-level1"
                maxLength={80}
                onChange={(event) => updateAddress("state", event.target.value)}
                required
                value={address.state}
              />
            </label>
            <label>
              <span>PIN code</span>
              <input
                autoComplete="postal-code"
                inputMode="numeric"
                maxLength={6}
                pattern="[0-9]{6}"
                onChange={(event) =>
                  updateAddress("postalCode", event.target.value)
                }
                required
                value={address.postalCode}
              />
            </label>
            <label>
              <span>
                Landmark <small>(optional)</small>
              </span>
              <input
                autoComplete="off"
                maxLength={120}
                onChange={(event) =>
                  updateAddress("landmark", event.target.value)
                }
                value={address.landmark}
              />
            </label>
          </div>
          <button
            className="store-address-save"
            disabled={savingAddress}
            onClick={(event) => {
              if (event.currentTarget.form?.reportValidity()) {
                void saveAddress();
              }
            }}
            type="button"
          >
            {savingAddress
              ? "Saving address..."
              : selectedId
                ? "Update saved address"
                : "Save this address"}
          </button>
        </section>

        <section
          className="store-checkout-card"
          aria-labelledby="payment-title"
        >
          <div className="store-checkout-section-heading">
            <span>03</span>
            <div>
              <h2 id="payment-title">Payment</h2>
              <p>Payment method and configuration will be decided later.</p>
            </div>
          </div>
          <p className="store-payment-notice">
            No payment details are collected now. Your order will be created
            with payment status pending.
          </p>
        </section>
      </div>

      <aside className="store-checkout-summary" aria-label="Order summary">
        <h2>Your order</h2>
        <div className="store-checkout-summary-items">
          {cart.items.map((item) => (
            <div className="store-checkout-item" key={item.productId}>
              <div className="store-checkout-item-image">
                {item.imageUrl ? (
                  <Image alt="" fill sizes="64px" src={item.imageUrl} />
                ) : (
                  <span aria-hidden="true">KB</span>
                )}
              </div>
              <div>
                <p>{item.name}</p>
                <span>
                  Qty {item.quantity} · {formatStorePrice(item.price)} each
                </span>
              </div>
              <strong>{formatStorePrice(item.price * item.quantity)}</strong>
            </div>
          ))}
        </div>
        <div className="store-checkout-total-row">
          <span>Subtotal</span>
          <span>{formatStorePrice(cart.subtotal)}</span>
        </div>
        <div className="store-checkout-total-row">
          <span>Delivery</span>
          <span>Free</span>
        </div>
        <div className="store-checkout-total-row store-checkout-grand-total">
          <span>Total payable</span>
          <span>{formatStorePrice(cart.subtotal)}</span>
        </div>
        <p className="store-checkout-delivery-note">
          Delivery is currently free. Any future charge will be shown before
          placing your order.
        </p>
        {error ? (
          <p className="store-form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button
          className="store-form-submit"
          disabled={submitting}
          type="submit"
        >
          {submitting ? "Placing your order..." : "Place order"}
        </button>
        <Link className="store-checkout-back" href="/cart">
          Return to shopping bag
        </Link>
      </aside>
    </form>
  );
}
