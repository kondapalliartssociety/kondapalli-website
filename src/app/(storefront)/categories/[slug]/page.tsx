import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Pagination } from "@/components/storefront/pagination";
import { ProductCard } from "@/components/storefront/product-card";
import { getCategoryBySlug, getCategoryProducts } from "@/lib/storefront-data";
import { parsePage, parseSlug } from "@/utils/storefront";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = parseSlug(rawSlug);
  if (!slug) return { title: "Category not found" };
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: category.name,
    description:
      category.description ||
      `Discover ${category.name} handmade Kondapalli wooden toys and traditional crafts.`,
    openGraph: {
      title: `${category.name} | Kondapalli Bommalu`,
      description: category.description,
      images: category.image
        ? [{ url: category.image, alt: category.name }]
        : [],
    },
  };
}

export default function CategoryDetailPage({ params, searchParams }: Props) {
  return (
    <main className="store-page" id="main-content">
      <Suspense fallback={<CategoryLoading />}>
        <CategoryContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CategoryContent({ params, searchParams }: Props) {
  const [{ slug: rawSlug }, query] = await Promise.all([params, searchParams]);
  await connection();
  const slug = parseSlug(rawSlug);
  if (!slug) notFound();
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const requestedPage = parsePage(query.page);
  const listing = await getCategoryProducts(slug, requestedPage, 12);
  const page = listing.pages > 0 ? Math.min(requestedPage, listing.pages) : 1;

  return (
    <>
      <nav aria-label="Breadcrumb" className="store-breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/categories">Categories</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{category.name}</span>
      </nav>
      <div className="store-page-heading store-category-heading">
        <p className="store-eyebrow">Kondapalli collection</p>
        <h1>{category.name}</h1>
        <p>
          {category.description ||
            "Explore handcrafted wooden toys from this collection."}
        </p>
      </div>
      {listing.products.length > 0 ? (
        <>
          <p className="store-results-summary">
            {listing.total} {listing.total === 1 ? "piece" : "pieces"} in this
            collection
          </p>
          <div className="store-product-grid">
            {listing.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination
            basePath={`/categories/${slug}`}
            page={page}
            pages={listing.pages}
          />
        </>
      ) : (
        <div className="store-empty-state store-list-empty">
          <h2>No products in this collection yet</h2>
          <p>Check back as new pieces are added to this category.</p>
          <Link className="store-text-link" href="/categories">
            Browse other categories <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
    </>
  );
}

function CategoryLoading() {
  return (
    <output aria-label="Loading category" className="store-loading">
      <span />
      <p>Loading this collection...</p>
    </output>
  );
}
