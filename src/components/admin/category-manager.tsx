"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import type { AdminCategory } from "@/components/admin/catalog-types";
import { getApiError } from "@/components/admin/catalog-types";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#e5ddcf] bg-[#fffefa] px-3.5 py-2.5 text-sm text-[#3b352d] outline-none placeholder:text-[#a69b8a] focus:border-[#a66a45] focus:ring-2 focus:ring-[#d8b99d]";

export function CategoryManager() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/admin/categories?all=true");
      if (!response.ok) throw new Error(await getApiError(response));
      const body = (await response.json()) as { categories: AdminCategory[] };
      setCategories(body.categories);
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load categories.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const payload = {
      name: String(data.get("name") ?? ""),
      description: String(data.get("description") ?? ""),
      image: String(data.get("image") ?? ""),
      isActive: data.get("isActive") === "on",
    };
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        editing
          ? `/api/admin/categories/${editing._id}`
          : "/api/admin/categories",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) throw new Error(await getApiError(response));
      setEditing(null);
      setIsCreating(false);
      setNotice(editing ? "Category updated." : "Category created.");
      await loadCategories();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save category.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function updateCategory(
    category: AdminCategory,
    action: "status" | "delete",
  ) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/categories/${category._id}`, {
        method: action === "delete" ? "DELETE" : "PATCH",
        headers:
          action === "status"
            ? { "Content-Type": "application/json" }
            : undefined,
        body:
          action === "status"
            ? JSON.stringify({
                name: category.name,
                description: category.description,
                image: category.image,
                isActive: !category.isActive,
              })
            : undefined,
      });
      if (!response.ok) throw new Error(await getApiError(response));
      setNotice(
        action === "delete" ? "Category deleted." : "Category status updated.",
      );
      await loadCategories();
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update category.",
      );
    }
  }

  const formCategory = editing ?? null;
  const showForm = isCreating || formCategory !== null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#82796b]">
            Organize your product catalog
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            Categories
          </h2>
        </div>
        <button
          className="rounded-xl bg-[#a45e3b] px-4 py-2.5 text-sm font-semibold text-white"
          onClick={() => {
            setEditing(null);
            setIsCreating(true);
            setError("");
          }}
          type="button"
        >
          Create category
        </button>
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

      {showForm ? (
        <form
          className="grid gap-4 rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:grid-cols-2 sm:p-6"
          key={formCategory?._id ?? "new"}
          onSubmit={saveCategory}
        >
          <div className="sm:col-span-2 flex items-center justify-between">
            <h3 className="font-semibold">
              {editing ? "Edit category" : "New category"}
            </h3>
            <button
              className="text-sm text-[#817665]"
              onClick={() => {
                setEditing(null);
                setIsCreating(false);
              }}
              type="button"
            >
              Cancel
            </button>
          </div>
          <label className="text-sm font-medium text-[#5d5549]">
            Name
            <input
              className={inputClass}
              defaultValue={formCategory?.name ?? ""}
              maxLength={100}
              name="name"
              required
            />
          </label>
          <label className="text-sm font-medium text-[#5d5549]">
            Image URL (optional)
            <input
              className={inputClass}
              defaultValue={formCategory?.image ?? ""}
              name="image"
              placeholder="https://…"
              type="url"
            />
          </label>
          <label className="text-sm font-medium text-[#5d5549] sm:col-span-2">
            Description
            <textarea
              className={inputClass}
              defaultValue={formCategory?.description ?? ""}
              maxLength={1000}
              name="description"
              rows={3}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-[#5d5549]">
            <input
              defaultChecked={formCategory?.isActive ?? true}
              name="isActive"
              type="checkbox"
            />
            Active category
          </label>
          <div className="sm:col-span-2">
            <button
              className="rounded-xl bg-[#80583b] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? "Saving…" : "Save category"}
            </button>
          </div>
        </form>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-[#e9e3d8] bg-[#fffdf8]">
        <div className="flex items-center justify-between border-b border-[#eee8de] px-5 py-4">
          <h3 className="font-semibold">All categories</h3>
          <span className="text-xs text-[#8a8174]">
            {categories.length} total
          </span>
        </div>
        {isLoading ? (
          <p className="p-6 text-sm text-[#82796b]">Loading categories…</p>
        ) : categories.length === 0 ? (
          <p className="p-6 text-sm text-[#82796b]">
            No categories yet. Create one to start organizing products.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#faf7f0] text-xs font-semibold tracking-wide text-[#897d6c] uppercase">
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Slug</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ebe2]">
                {categories.map((category) => (
                  <tr key={category._id}>
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#423a31]">
                        {category.name}
                      </p>
                      {category.description ? (
                        <p className="mt-1 max-w-sm truncate text-xs text-[#928979]">
                          {category.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 text-[#817665]">
                      {category.slug}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${category.isActive ? "bg-[#edf3e7] text-[#536d42]" : "bg-[#f1eee8] text-[#7d7468]"}`}
                      >
                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="space-x-3 px-5 py-4 text-right whitespace-nowrap">
                      <button
                        className="text-xs font-medium text-[#80583b]"
                        onClick={() => {
                          setEditing(category);
                          setIsCreating(false);
                          setError("");
                        }}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        className="text-xs font-medium text-[#80583b]"
                        onClick={() => void updateCategory(category, "status")}
                        type="button"
                      >
                        {category.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        className="text-xs font-medium text-[#a34b36]"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete category “${category.name}”?`,
                            )
                          )
                            void updateCategory(category, "delete");
                        }}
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
      </section>
    </div>
  );
}
