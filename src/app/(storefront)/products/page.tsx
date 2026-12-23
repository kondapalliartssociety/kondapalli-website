import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Pagination } from "@/components/storefront/pagination";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductFilters } from "@/components/storefront/product-filters";
import { getProductListing, type ProductSort } from "@/lib/storefront-data";
import { parsePage, parseQuery } from "@/utils/storefront";

export const metadata: Metadata = {
  title: "Shop Handmade Kondapalli Toys",
  description:
    "Browse authentic handmade Kondapalli wooden toys. Search the collection, explore categories, and find a piece made with care.",
};

type SearchParams = Promise<{
  search?: string | string[];
  category?: string | string[];
  sort?: string | string[];
  page?: string | string[];
}>;

export default function ProductsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="store-page" id="main-content">
      <Suspense fallback={<ListingLoading />}>
        <ProductListingContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ProductListingContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  await connection();
  const search = parseQuery(params.search);
  const rawCategory = parseQuery(params.category, 80);
  const categorySlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawCategory)
    ? rawCategory
    : "";
  const sortValue = parseQuery(params.sort);
  const sort: ProductSort =
    sortValue === "price-asc" || sortValue === "price-desc"
      ? sortValue
      : "newest";
  const requestedPage = parsePage(params.page);
  const listing = await getProductListing({
    page: requestedPage,
    pageSize: 12,
    search,
    categorySlug,
    sort,
  });
  const page = listing.pages > 0 ? Math.min(requestedPage, listing.pages) : 1;

  return (
    <>
      <div className="store-page-heading">
        <p className="store-eyebrow">The collection</p>
        <h1>Shop Kondapalli Bommalu</h1>
        <p>
          Handcrafted wooden toys with stories, character and a sense of place.
        </p>
      </div>
      <ProductFilters
        categories={listing.categories}
        categorySlug={categorySlug}
        search={search}
        sort={sort}
      />
      <div className="store-results-summary" aria-live="polite">
        {listing.total} {listing.total === 1 ? "piece" : "pieces"} in the
        collection
        {search ? ` matching “${search}”` : ""}
      </div>
      {listing.products.length > 0 ? (
        <>
          <div className="store-product-grid">
            {listing.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination
            category={categorySlug}
            page={page}
            pages={listing.pages}
            search={search}
            sort={sort}
          />
        </>
      ) : (
        <div className="store-empty-state store-list-empty">
          <h2>No pieces found</h2>
          <p>Try another search or category to discover what is available.</p>
        </div>
      )}
    </>
  );
}

function ListingLoading() {
  return (
    <output aria-label="Loading products" className="store-loading">
      <span />
      <p>Loading the collection...</p>
    </output>
  );
}
