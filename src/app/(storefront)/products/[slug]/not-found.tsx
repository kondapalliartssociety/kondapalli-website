import Link from "next/link";

export default function ProductNotFound() {
  return (
    <main className="store-not-found" id="main-content">
      <p className="store-eyebrow">Not in this collection</p>
      <h1>We could not find that piece.</h1>
      <p>The product may be unavailable or its page may have moved.</p>
      <Link className="store-primary-link" href="/products">
        Browse the collection
      </Link>
    </main>
  );
}
