"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { useCart } from "@/components/storefront/cart-provider";

export function CustomerProfileForm({
  name: initialName,
  email,
  phoneNumber: initialPhoneNumber,
  returnTo,
  completion = false,
}: {
  name: string;
  email: string;
  phoneNumber: string;
  returnTo: string;
  completion?: boolean;
}) {
  const router = useRouter();
  const { refreshSession } = useCart();
  const [name, setName] = useState(initialName);
  const [phoneNumber, setPhoneNumber] = useState(initialPhoneNumber);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phoneNumber }),
      });
      const body: unknown = await response.json().catch(() => null);
      const record =
        typeof body === "object" && body !== null
          ? (body as Record<string, unknown>)
          : {};
      if (!response.ok) {
        throw new Error(
          typeof record.error === "string"
            ? record.error
            : "Your profile could not be saved.",
        );
      }
      await refreshSession();
      router.replace(completion ? returnTo : "/account");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Your profile could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="store-auth-form store-profile-form" onSubmit={submit}>
      <label>
        <span>Full name</span>
        <input
          autoComplete="name"
          maxLength={120}
          onChange={(event) => setName(event.target.value)}
          required
          value={name}
        />
      </label>
      <label>
        <span>Email address</span>
        <input autoComplete="email" readOnly type="email" value={email} />
      </label>
      <label>
        <span>Phone number</span>
        <input
          autoComplete="tel"
          maxLength={24}
          onChange={(event) => setPhoneNumber(event.target.value)}
          required
          type="tel"
          value={phoneNumber}
        />
      </label>
      {error ? (
        <p className="store-form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="store-form-submit" disabled={pending} type="submit">
        {pending ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}
