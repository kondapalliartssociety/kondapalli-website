import Link from "next/link";

export default function CategoryNotFound() {
  return (
    <main className="store-not-found" id="main-content">
      <p className="store-eyebrow">Collection not found</p>
      <h1>This collection is not available.</h1>
      <p>It may have been moved or is not currently published.</p>
      <Link className="store-primary-link" href="/categories">
        Browse categories
      </Link>
    </main>
  );
}
