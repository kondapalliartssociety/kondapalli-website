"use client";

export default function OrdersError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="store-page store-order-page" id="main-content">
      <section className="store-order-empty">
        <h1>Orders are unavailable</h1>
        <p>We could not load your order details. Please try again.</p>
        <button
          className="store-form-submit"
          onClick={() => reset()}
          type="button"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
