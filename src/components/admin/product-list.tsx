"use client";

import Image from "next/image";
import Link from "next/link";
import type { FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import type {
  AdminCategory,
  AdminProduct,
} from "@/components/admin/catalog-types";
import { formatPrice, getApiError } from "@/components/admin/catalog-types";

type ProductPage = {
  products: AdminProduct[];
  pagination: { page: number; pages: number; total: number };
};

export function ProductList() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProducts = useCallback(
    async (signal: AbortSignal) => {
      setIsLoading(true);
      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: "12",
          search,
          category,
          status,
        });
        const [productResponse, categoryResponse] = await Promise.all([
          fetch(`/api/admin/products?${query}`, { signal }),
          fetch("/api/admin/categories?all=true", { signal }),
        ]);
        if (!productResponse.ok)
          throw new Error(await getApiError(productResponse));
        if (!categoryResponse.ok)
          throw new Error(await getApiError(categoryResponse));
        const result = (await productResponse.json()) as ProductPage;
        const categoryResult = (await categoryResponse.json()) as {
          categories: AdminCategory[];
        };
        setProducts(result.products);
        setPages(Math.max(1, result.pagination.pages));
        setTotal(result.pagination.total);
        setCategories(categoryResult.categories);
        setError("");
      } catch (loadError) {
        if (
          loadError instanceof DOMException &&
          loadError.name === "AbortError"
        )
          return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load products.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [category, page, search, status],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadProducts(controller.signal);
    return () => controller.abort();
  }, [loadProducts]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function setProductActive(product: AdminProduct, active: boolean) {
    const categoryId =
      typeof product.category === "string"
        ? product.category
        : product.category._id;
    try {
      const response = await fetch(`/api/admin/products/${product._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: product.name,
          shortDescription: product.shortDescription,
          description: product.description,
          price: product.price,
          originalPrice: product.originalPrice,
          categoryId,
          images: product.images,
          stock: product.stock,
          isFeatured: product.isFeatured,
          isActive: active,
        }),
      });
      if (!response.ok) throw new Error(await getApiError(response));
      setNotice(active ? "Product published." : "Product deactivated.");
      setError("");
      const controller = new AbortController();
      await loadProducts(controller.signal);
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "Unable to update product.",
      );
    }
  }

  async function deactivateProduct(product: AdminProduct) {
    if (
      !window.confirm(
        `Deactivate “${product.name}”? Its product history will be preserved.`,
      )
    )
      return;
    try {
      const response = await fetch(`/api/admin/products/${product._id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error(await getApiError(response));
      setNotice(
        "Product deactivated. Its history and images have been preserved.",
      );
      setError("");
      const controller = new AbortController();
      await loadProducts(controller.signal);
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "Unable to deactivate product.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#82796b]">
            Manage your Kondapalli toy collection
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            Products
          </h2>
        </div>
        <Link
          className="rounded-xl bg-[#a45e3b] px-4 py-2.5 text-sm font-semibold text-white"
          href="/admin/dashboard/products/new"
        >
          Add product
        </Link>
      </div>

      {error ? (
        <p
          className="rounded-xl border border-[#e8c8b8] bg-[#fff6f1] px-4 py-3 text-sm text-[#8d422d]"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <output className="block rounded-xl border border-[#d9e3cf] bg-[#f4f8ef] px-4 py-3 text-sm text-[#536a42]">
          {notice}
        </output>
      ) : null}

      <section className="rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-4 sm:p-5">
        <form
          className="grid gap-3 md:grid-cols-[minmax(180px,1fr)_minmax(150px,210px)_minmax(130px,170px)_auto]"
          onSubmit={submitSearch}
        >
          <label className="sr-only" htmlFor="product-search">
            Search products
          </label>
          <input
            className="rounded-xl border border-[#e5ddcf] bg-[#fffefa] px-3.5 py-2.5 text-sm outline-none focus:border-[#a66a45]"
            id="product-search"
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search products…"
            value={searchInput}
          />
          <label className="sr-only" htmlFor="category-filter">
            Filter by category
          </label>
          <select
            className="rounded-xl border border-[#e5ddcf] bg-[#fffefa] px-3.5 py-2.5 text-sm text-[#51483e]"
            id="category-filter"
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            value={category}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="status-filter">
            Filter by status
          </label>
          <select
            className="rounded-xl border border-[#e5ddcf] bg-[#fffefa] px-3.5 py-2.5 text-sm text-[#51483e]"
            id="status-filter"
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            value={status}
          >
            <option value="all">All statuses</option>
            <option value="active">Published</option>
            <option value="inactive">Draft / inactive</option>
          </select>
          <button
            className="rounded-xl border border-[#e5ddcf] px-4 py-2.5 text-sm font-medium text-[#655746]"
            type="submit"
          >
            Search
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#e9e3d8] bg-[#fffdf8]">
        <div className="flex items-center justify-between border-b border-[#eee8de] px-5 py-4">
          <h3 className="font-semibold">Product catalog</h3>
          <span className="text-xs text-[#8a8174]">{total} products</span>
        </div>
        {isLoading ? (
          <p className="p-6 text-sm text-[#82796b]">Loading products…</p>
        ) : products.length === 0 ? (
          <p className="p-6 text-sm text-[#82796b]">
            No products match these filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-sm">
              <thead className="bg-[#faf7f0] text-xs font-semibold tracking-wide text-[#897d6c] uppercase">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ebe2]">
                {products.map((product) => (
                  <tr key={product._id}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#eee7db] bg-[#f7f2e9]">
                          {product.images[0] ? (
                            <Image
                              alt=""
                              className="object-cover"
                              fill
                              sizes="48px"
                              src={product.images[0].url}
                              unoptimized
                            />
                          ) : (
                            <span className="text-[10px] text-[#9b8c76]">
                              No image
                            </span>
                          )}
                        </div>
                        <div>
                          <Link
                            className="font-medium text-[#423a31]"
                            href={`/admin/dashboard/products/${product._id}`}
                          >
                            {product.name}
                          </Link>
                          {product.isFeatured ? (
                            <span className="ml-2 rounded-full bg-[#f6ead9] px-2 py-0.5 text-[10px] font-medium text-[#8c5b2e]">
                              Featured
                            </span>
                          ) : null}
                          <p className="mt-1 text-xs text-[#928979]">
                            {product.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[#71685c]">
                      {typeof product.category === "string"
                        ? "—"
                        : product.category.name}
                    </td>
                    <td className="px-5 py-4 font-medium text-[#51483e]">
                      {formatPrice(product.price)}
                    </td>
                    <td className="px-5 py-4 text-[#71685c]">
                      {product.stock}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${product.isActive ? "bg-[#edf3e7] text-[#536d42]" : "bg-[#f1eee8] text-[#7d7468]"}`}
                      >
                        {product.isActive ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="space-x-3 px-5 py-4 text-right whitespace-nowrap">
                      <Link
                        className="text-xs font-medium text-[#80583b]"
                        href={`/admin/dashboard/products/${product._id}`}
                      >
                        View
                      </Link>
                      <Link
                        className="text-xs font-medium text-[#80583b]"
                        href={`/admin/dashboard/products/${product._id}/edit`}
                      >
                        Edit
                      </Link>
                      <button
                        className="text-xs font-medium text-[#80583b]"
                        onClick={() =>
                          void setProductActive(product, !product.isActive)
                        }
                        type="button"
                      >
                        {product.isActive ? "Deactivate" : "Publish"}
                      </button>
                      <button
                        className="text-xs font-medium text-[#a34b36]"
                        onClick={() => void deactivateProduct(product)}
                        type="button"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-[#eee8de] px-5 py-3">
          <span className="text-xs text-[#8a8174]">
            Page {page} of {pages}
          </span>
          <div className="flex gap-2">
            <button
              className="rounded-lg border border-[#e5ddcf] px-3 py-1.5 text-xs disabled:opacity-40"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((value) => value - 1)}
              type="button"
            >
              Previous
            </button>
            <button
              className="rounded-lg border border-[#e5ddcf] px-3 py-1.5 text-xs disabled:opacity-40"
              disabled={page >= pages || isLoading}
              onClick={() => setPage((value) => value + 1)}
              type="button"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
