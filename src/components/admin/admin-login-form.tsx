"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

type LoginResponse = {
  error?: string;
  redirectTo?: string;
};

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as LoginResponse;

      if (!response.ok) {
        setError(result.error ?? "Unable to sign in. Please try again.");
        return;
      }

      router.replace(result.redirectTo ?? "/admin/dashboard");
      router.refresh();
    } catch {
      setError(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
      <div>
        <label
          className="mb-2 block text-sm font-medium text-[#484338]"
          htmlFor="email"
        >
          Email address
        </label>
        <input
          autoComplete="username"
          className="w-full rounded-xl border border-[#ddd2be] bg-white px-4 py-3 text-sm outline-none placeholder:text-[#b4aa99] focus:border-[#956c49] focus:ring-4 focus:ring-[#dbc3a9]"
          id="email"
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="admin@example.com"
          required
          type="email"
          value={email}
        />
      </div>

      <div>
        <label
          className="mb-2 block text-sm font-medium text-[#484338]"
          htmlFor="password"
        >
          Password
        </label>
        <div className="relative">
          <input
            autoComplete="current-password"
            className="w-full rounded-xl border border-[#ddd2be] bg-white px-4 py-3 pr-16 text-sm outline-none placeholder:text-[#b4aa99] focus:border-[#956c49] focus:ring-4 focus:ring-[#dbc3a9]"
            id="password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type={showPassword ? "text" : "password"}
            value={password}
          />
          <button
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-3 text-xs font-medium text-[#80583b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80583b]"
            onClick={() => setShowPassword(!showPassword)}
            type="button"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      {error ? (
        <p
          className="rounded-xl border border-[#e8c8bd] bg-[#fff4ef] px-4 py-3 text-sm text-[#913f32]"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <button
        className="flex w-full items-center justify-center rounded-xl bg-[#80583b] px-4 py-3.5 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80583b] disabled:cursor-wait disabled:opacity-70"
        disabled={isLoading}
        type="submit"
      >
        {isLoading ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
