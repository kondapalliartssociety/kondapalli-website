"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/storefront/cart-provider";

export function CustomerLogoutButton() {
  const router = useRouter();
  const { logout } = useCart();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setPending(true);
    setError("");
    try {
      await logout();
      router.replace("/");
      router.refresh();
    } catch (logoutError) {
      setError(
        logoutError instanceof Error
          ? logoutError.message
          : "Could not sign out.",
      );
      setPending(false);
    }
  }

  return (
    <div>
      <button
        className="store-secondary-button"
        disabled={pending}
        onClick={() => void signOut()}
        type="button"
      >
        {pending ? "Signing out..." : "Sign out"}
      </button>
      {error ? (
        <p className="store-form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
