"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { AdminProduct } from "@/components/admin/catalog-types";
import { formatPrice, getApiError } from "@/components/admin/catalog-types";

export function ProductDetails({ productId }: { productId: string }) {
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadProduct() {
      try {
        const response = await fetch(`/api/admin/products/${productId}`);
        if (!response.ok) throw new Error(await getApiError(response));
        const result = (await response.json()) as { product: AdminProduct };
        if (!cancelled) setProduct(result.product);
      } catch (loadError) {
        if (!cancelled)
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load product.",
          );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void loadProduct();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (isLoading)
    return (
      <p className="rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-6 text-sm text-[#82796b]">
        Loading product…
      </p>
    );
  if (!product)
    return (
      <p
        className="rounded-2xl border border-[#e8c8b8] bg-[#fff6f1] p-5 text-sm text-[#8d422d]"
        role="alert"
      >
        {error || "Product not found."}
      </p>
    );

  const category =
    typeof product.category === "string" ? "—" : product.category.name;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            className="text-sm font-medium text-[#94613e]"
            href="/admin/dashboard/products"
          >
            ← Products
          </Link>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">
            {product.name}
          </h2>
          <p className="mt-1 text-sm text-[#82796b]">{product.slug}</p>
        </div>
        <Link
          className="rounded-xl bg-[#a45e3b] px-4 py-2.5 text-sm font-semibold text-white"
          href={`/admin/dashboard/products/${product._id}/edit`}
        >
          Edit product
        </Link>
      </div>
      <section className="grid gap-6 rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)] sm:p-7">
        <div>
          {product.images.length ? (
            <>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#f7f2e9]">
                <Image
                  alt={`${product.name} image`}
                  className="object-contain"
                  fill
                  sizes="(max-width: 640px) 100vw, 65vw"
                  src={product.images[0].url}
                  unoptimized
                />
              </div>
              {product.images.length > 1 ? (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {product.images.slice(1).map((image, index) => (
                    <div
                      className="relative aspect-square overflow-hidden rounded-xl bg-[#f7f2e9]"
                      key={image.publicId}
                    >
                      <Image
                        alt={`${product.name} image ${index + 2}`}
                        className="object-cover"
                        fill
                        sizes="25vw"
                        src={image.url}
                        unoptimized
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-[#f7f2e9] text-sm text-[#958977]">
              No product images
            </div>
          )}
        </div>
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${product.isActive ? "bg-[#edf3e7] text-[#536d42]" : "bg-[#f1eee8] text-[#7d7468]"}`}
            >
              {product.isActive ? "Published" : "Draft"}
            </span>
            {product.isFeatured ? (
              <span className="rounded-full bg-[#f6ead9] px-3 py-1 text-xs font-medium text-[#8c5b2e]">
                Featured
              </span>
            ) : null}
          </div>
          <div>
            <p className="text-xs font-medium tracking-wide text-[#948978] uppercase">
              Price
            </p>
            <p className="mt-1 text-2xl font-semibold text-[#4d4134]">
              {formatPrice(product.price)}
            </p>
            {product.originalPrice ? (
              <p className="mt-1 text-sm text-[#897d6c]">
                Original price: {formatPrice(product.originalPrice)}
              </p>
            ) : null}
          </div>
          <dl className="grid grid-cols-2 gap-4 border-y border-[#eee8de] py-4 text-sm">
            <div>
              <dt className="text-xs text-[#928979]">Category</dt>
              <dd className="mt-1 font-medium text-[#554c40]">{category}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#928979]">Stock</dt>
              <dd className="mt-1 font-medium text-[#554c40]">
                {product.stock}
              </dd>
            </div>
          </dl>
          {product.shortDescription ? (
            <p className="text-sm leading-6 text-[#6f665a]">
              {product.shortDescription}
            </p>
          ) : null}
        </div>
      </section>
      {product.description ? (
        <section className="rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
          <h3 className="font-semibold">Full description</h3>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#6f665a]">
            {product.description}
          </p>
        </section>
      ) : null}
    </div>
  );
}
