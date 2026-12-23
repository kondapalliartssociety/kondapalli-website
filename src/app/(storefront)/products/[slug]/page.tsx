import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductGallery } from "@/components/storefront/product-gallery";
import { ProductPurchasePanel } from "@/components/storefront/product-purchase-panel";
import { getProductBySlug, getRelatedProducts } from "@/lib/storefront-data";
import { parseSlug } from "@/utils/storefront";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = parseSlug(rawSlug);
  if (!slug) return { title: "Product not found" };
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description:
      product.shortDescription ||
      `${product.name}, a handcrafted wooden toy from Kondapalli, Andhra Pradesh.`,
    openGraph: {
      title: `${product.name} | Kondapalli Bommalu`,
      description:
        product.shortDescription || product.description.slice(0, 180),
      images: product.images[0]
        ? [{ url: product.images[0].url, alt: product.name }]
        : [],
    },
  };
}

export default function ProductDetailPage({ params }: Props) {
  return (
    <main className="store-page store-product-detail-page" id="main-content">
      <Suspense fallback={<DetailLoading />}>
        <ProductDetailContent params={params} />
      </Suspense>
    </main>
  );
}

async function ProductDetailContent({ params }: Props) {
  const { slug: rawSlug } = await params;
  await connection();
  const slug = parseSlug(rawSlug);
  if (!slug) notFound();
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const relatedProducts = await getRelatedProducts(
    product.category.slug,
    product.id,
  );
  return (
    <>
      <nav aria-label="Breadcrumb" className="store-breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/products">Shop</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/categories/${product.category.slug}`}>
          {product.category.name}
        </Link>
      </nav>
      <section className="store-product-detail">
        <ProductGallery images={product.images} productName={product.name} />
        <div className="store-product-information">
          <Link
            className="store-product-category"
            href={`/categories/${product.category.slug}`}
          >
            {product.category.name}
          </Link>
          <h1>{product.name}</h1>
          {product.shortDescription ? (
            <p className="store-product-short-description">
              {product.shortDescription}
            </p>
          ) : null}
          <ProductPurchasePanel
            originalPrice={product.originalPrice}
            price={product.price}
            product={{
              productId: product.id,
              name: product.name,
              slug: product.slug,
              imageUrl: product.images[0]?.url ?? null,
              categoryName: product.category.name,
              categorySlug: product.category.slug,
              price: product.price,
              originalPrice: product.originalPrice,
              stock: product.stock,
            }}
            stock={product.stock}
          />
          <div className="store-detail-description">
            <h2>About this piece</h2>
            <p>
              {product.description ||
                "A handcrafted piece from the Kondapalli collection."}
            </p>
          </div>
          <p className="store-detail-category">
            Category{" "}
            <Link href={`/categories/${product.category.slug}`}>
              {product.category.name}
            </Link>
          </p>
        </div>
      </section>
      {relatedProducts.length > 0 ? (
        <section
          aria-labelledby="related-heading"
          className="store-related-section"
        >
          <div className="store-section-heading">
            <div>
              <p className="store-eyebrow">From the same collection</p>
              <h2 id="related-heading">You may also like</h2>
            </div>
          </div>
          <div className="store-product-grid">
            {relatedProducts.map((relatedProduct) => (
              <ProductCard key={relatedProduct.id} product={relatedProduct} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

function DetailLoading() {
  return (
    <output aria-label="Loading product" className="store-loading">
      <span />
      <p>Loading product details...</p>
    </output>
  );
}
