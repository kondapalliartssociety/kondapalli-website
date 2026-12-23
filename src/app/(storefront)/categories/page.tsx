import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CategoryCard } from "@/components/storefront/category-card";
import { getStorefrontCategories } from "@/lib/storefront-data";

export const metadata: Metadata = {
  title: "Browse Toy Categories",
  description:
    "Explore active Kondapalli Bommalu collections and discover traditional wooden toys by category.",
};

export default function CategoriesPage() {
  return (
    <main className="store-page" id="main-content">
      <Suspense fallback={<CategoriesLoading />}>
        <CategoriesContent />
      </Suspense>
    </main>
  );
}

async function CategoriesContent() {
  await connection();
  const categories = await getStorefrontCategories();

  return (
    <>
      <div className="store-page-heading">
        <p className="store-eyebrow">Explore the collections</p>
        <h1>Browse by category</h1>
        <p>
          Find a collection that speaks to you and discover its handcrafted
          pieces.
        </p>
      </div>
      {categories.length > 0 ? (
        <div className="store-category-grid store-category-grid-page">
          {categories.map((category) => (
            <CategoryCard category={category} key={category.id} />
          ))}
        </div>
      ) : (
        <div className="store-empty-state store-list-empty">
          <h2>Categories are being prepared</h2>
          <p>Available collections will appear here soon.</p>
          <Link className="store-text-link" href="/products">
            Browse all products <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
    </>
  );
}

function CategoriesLoading() {
  return (
    <output aria-label="Loading categories" className="store-loading">
      <span />
      <p>Loading collections...</p>
    </output>
  );
}
