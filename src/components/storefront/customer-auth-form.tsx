"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { useCart } from "@/components/storefront/cart-provider";

type Props = {
  mode: "login" | "register";
  returnTo: string;
  googleError?: string;
};

const GOOGLE_ERRORS: Record<string, string> = {
  google_not_configured:
    "Google sign-in is not configured yet. Please use email and password.",
  google_cancelled: "Google sign-in was cancelled.",
  google_invalid_response:
    "Google sign-in could not be verified. Please try again.",
  google_profile_invalid:
    "Google did not provide a complete verified profile. Please try again.",
  google_account_conflict:
    "This email is linked to a different Google account.",
  google_unavailable:
    "Google sign-in is temporarily unavailable. Please try again.",
};

export function CustomerAuthForm({ mode, returnTo, googleError }: Props) {
  const router = useRouter();
  const { refreshSession } = useCart();
  const isRegister = mode === "register";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const response = await fetch(
        isRegister ? "/api/customer/register" : "/api/customer/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            email,
            phoneNumber,
            password,
            returnTo,
          }),
        },
      );
      const body: unknown = await response.json().catch(() => null);
      const record =
        typeof body === "object" && body !== null
          ? (body as Record<string, unknown>)
          : {};
      if (!response.ok) {
        throw new Error(
          typeof record.error === "string"
            ? record.error
            : "Your account request could not be completed.",
        );
      }
      const destination =
        typeof record.nextPath === "string" ? record.nextPath : "/account";
      await refreshSession();
      router.replace(destination);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Your account request could not be completed.",
      );
    } finally {
      setPending(false);
    }
  }

  const googleHref = `/api/customer/google/start?returnTo=${encodeURIComponent(returnTo)}`;
  const googleMessage = googleError ? GOOGLE_ERRORS[googleError] : undefined;
  const feedback = error || googleMessage;

  return (
    <section
      aria-labelledby="customer-auth-heading"
      className="store-auth-card"
    >
      <p className="store-eyebrow">
        {isRegister ? "Create your customer account" : "Welcome back"}
      </p>
      <h1 id="customer-auth-heading">
        {isRegister ? "Join the collection" : "Sign in to your account"}
      </h1>
      <p className="store-auth-intro">
        {isRegister
          ? "Save your details and keep your shopping bag available across devices."
          : "Sign in to access your account and saved shopping bag."}
      </p>

      <a className="store-google-button" href={googleHref}>
        <svg
          aria-hidden="true"
          fill="none"
          height="18"
          viewBox="0 0 18 18"
          width="18"
        >
          <path
            d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.56 2.69-3.86 2.69-6.62Z"
            fill="#4285F4"
          />
          <path
            d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.35 0-4.35-1.59-5.06-3.73H.93v2.33A9 9 0 0 0 9 18Z"
            fill="#34A853"
          />
          <path
            d="M3.94 10.69a5.4 5.4 0 0 1 0-3.38V4.98H.93a9 9 0 0 0 0 8.04l3.01-2.33Z"
            fill="#FBBC05"
          />
          <path
            d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .93 4.98l3.01 2.33C4.65 5.17 6.65 3.58 9 3.58Z"
            fill="#EA4335"
          />
        </svg>
        Continue with Google
      </a>
      <div aria-hidden="true" className="store-auth-divider">
        <span>or continue with email</span>
      </div>

      <form className="store-auth-form" onSubmit={submit}>
        {isRegister ? (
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
        ) : null}
        <label>
          <span>Email address</span>
          <input
            autoComplete="email"
            maxLength={254}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        {isRegister ? (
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
        ) : null}
        <label>
          <span>Password</span>
          <input
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={isRegister ? 10 : undefined}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        {feedback ? (
          <p className="store-form-error" role="alert">
            {feedback}
          </p>
        ) : null}
        <button className="store-form-submit" disabled={pending} type="submit">
          {pending
            ? "Please wait..."
            : isRegister
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <p className="store-auth-switch">
        {isRegister ? "Already have an account?" : "New to Kondapalli Bommalu?"}{" "}
        <Link
          href={
            isRegister
              ? `/login?returnTo=${encodeURIComponent(returnTo)}`
              : `/register?returnTo=${encodeURIComponent(returnTo)}`
          }
        >
          {isRegister ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}
