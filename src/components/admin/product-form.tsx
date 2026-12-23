"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
import type {
  AdminCategory,
  AdminProduct,
} from "@/components/admin/catalog-types";
import { getApiError } from "@/components/admin/catalog-types";

type ProductImage = { url: string; publicId: string };
type SelectedImage = { file: File; preview: string };
type ProductResponse = { product: AdminProduct; imageCleanupPending?: boolean };

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#e5ddcf] bg-[#fffefa] px-3.5 py-2.5 text-sm text-[#3b352d] outline-none placeholder:text-[#a69b8a] focus:border-[#a66a45] focus:ring-2 focus:ring-[#d8b99d]";
const acceptedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const maxImageSize = 5 * 1024 * 1024;

export function ProductForm({
  initialProductId,
}: {
  initialProductId?: string;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [productId, setProductId] = useState(initialProductId ?? "");
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const selectedImagesRef = useRef<SelectedImage[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(initialProductId));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    name: "",
    shortDescription: "",
    description: "",
    price: "",
    originalPrice: "",
    categoryId: "",
    stock: "0",
    isFeatured: false,
  });

  useEffect(() => {
    let cancelled = false;
    async function loadFormData() {
      setIsLoading(true);
      try {
        const categoryResponse = await fetch("/api/admin/categories?all=true");
        if (!categoryResponse.ok)
          throw new Error(await getApiError(categoryResponse));
        const categoryResult = (await categoryResponse.json()) as {
          categories: AdminCategory[];
        };
        if (cancelled) return;
        setCategories(categoryResult.categories);
        if (categoryResult.categories.length > 0) {
          setForm((current) => ({
            ...current,
            categoryId: current.categoryId || categoryResult.categories[0]._id,
          }));
        }
        if (initialProductId) {
          const productResponse = await fetch(
            `/api/admin/products/${initialProductId}`,
          );
          if (!productResponse.ok)
            throw new Error(await getApiError(productResponse));
          const result = (await productResponse.json()) as ProductResponse;
          if (cancelled) return;
          const product = result.product;
          const categoryId =
            typeof product.category === "string"
              ? product.category
              : product.category._id;
          setProductId(product._id);
          setForm({
            name: product.name,
            shortDescription: product.shortDescription ?? "",
            description: product.description ?? "",
            price: String(product.price),
            originalPrice:
              product.originalPrice == null
                ? ""
                : String(product.originalPrice),
            categoryId,
            stock: String(product.stock),
            isFeatured: product.isFeatured,
          });
          setImages(product.images ?? []);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load product.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void loadFormData();
    return () => {
      cancelled = true;
    };
  }, [initialProductId]);

  useEffect(() => {
    selectedImagesRef.current = selectedImages;
  }, [selectedImages]);

  useEffect(() => {
    return () => {
      selectedImagesRef.current.forEach((image) => {
        URL.revokeObjectURL(image.preview);
      });
    };
  }, []);

  function chooseImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");
    const available = 8 - images.length - selectedImages.length;
    if (files.length > available) {
      setError("A product can have up to 8 images.");
      return;
    }
    const invalidFile = files.find(
      (file) =>
        !acceptedTypes.has(file.type) ||
        file.size === 0 ||
        file.size > maxImageSize,
    );
    if (invalidFile) {
      setError(
        "Choose JPEG, PNG, WebP, or AVIF images smaller than 5 MB each.",
      );
      return;
    }
    setSelectedImages((current) => [
      ...current,
      ...files.map((file) => ({ file, preview: URL.createObjectURL(file) })),
    ]);
  }

  async function removeSelectedImage(index: number) {
    const removed = selectedImages[index];
    if (removed) URL.revokeObjectURL(removed.preview);
    setSelectedImages((current) =>
      current.filter((_, currentIndex) => currentIndex !== index),
    );
  }

  async function removeExistingImage(index: number) {
    setImages((current) =>
      current.filter((_, currentIndex) => currentIndex !== index),
    );
  }

  async function uploadSelectedImages(): Promise<ProductImage[]> {
    const uploaded: ProductImage[] = [];
    try {
      for (const selected of selectedImages) {
        const data = new FormData();
        data.append("file", selected.file);
        const response = await fetch("/api/admin/uploads", {
          method: "POST",
          body: data,
        });
        if (!response.ok) throw new Error(await getApiError(response));
        const result = (await response.json()) as { image: ProductImage };
        uploaded.push(result.image);
      }
      return uploaded;
    } catch (uploadError) {
      const cleanupResults = await Promise.allSettled(
        uploaded.map((image) =>
          fetch("/api/admin/uploads", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ publicId: image.publicId }),
          }),
        ),
      );
      const cleanupFailed = cleanupResults.some(
        (result) => result.status === "rejected" || !result.value.ok,
      );
      if (cleanupFailed) {
        const message =
          uploadError instanceof Error
            ? uploadError.message
            : "An image upload failed.";
        throw new Error(
          `${message} Some uploaded images could not be removed from Cloudinary.`,
        );
      }
      throw uploadError;
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const isActive =
      submitter instanceof HTMLButtonElement && submitter.value === "publish";
    if (!form.categoryId) {
      setError("Create a category before adding products.");
      return;
    }
    if (isActive && images.length + selectedImages.length === 0) {
      setError("Add at least one product image before publishing.");
      return;
    }

    setIsSaving(true);
    setError("");
    setNotice("");
    let uploadedImages: ProductImage[] = [];
    let shouldCleanupUploaded = false;
    try {
      uploadedImages = await uploadSelectedImages();
      const response = await fetch(
        productId ? `/api/admin/products/${productId}` : "/api/admin/products",
        {
          method: productId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            price: Number(form.price),
            originalPrice: form.originalPrice.trim()
              ? Number(form.originalPrice)
              : null,
            stock: Number(form.stock),
            images: [...images, ...uploadedImages],
            isActive,
          }),
        },
      );
      if (!response.ok) {
        shouldCleanupUploaded = true;
        throw new Error(await getApiError(response));
      }
      const result = (await response.json()) as ProductResponse;
      setProductId(result.product._id);
      setImages(result.product.images ?? []);
      selectedImages.forEach((image) => {
        URL.revokeObjectURL(image.preview);
      });
      setSelectedImages([]);
      setNotice(
        `${isActive ? "Product published" : "Draft saved"}.${result.imageCleanupPending ? " Some old images could not be removed from Cloudinary." : ""}`,
      );
      if (fileInput.current) fileInput.current.value = "";
      if (!productId) {
        router.replace(`/admin/dashboard/products/${result.product._id}/edit`);
      }
    } catch (saveError) {
      let cleanupFailed = false;
      if (shouldCleanupUploaded && uploadedImages.length > 0) {
        const cleanupResults = await Promise.allSettled(
          uploadedImages.map((image) =>
            fetch("/api/admin/uploads", {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ publicId: image.publicId }),
            }),
          ),
        );
        cleanupFailed = cleanupResults.some(
          (result) => result.status === "rejected" || !result.value.ok,
        );
      }
      const message =
        saveError instanceof Error
          ? saveError.message
          : "Unable to save product.";
      setError(
        cleanupFailed
          ? `${message} An uploaded image could not be cleaned up; remove it from Cloudinary before reusing it.`
          : message,
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <p className="rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-6 text-sm text-[#82796b]">
        Loading product…
      </p>
    );
  }

  const totalImages = images.length + selectedImages.length;

  return (
    <form className="space-y-6" onSubmit={saveProduct}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            className="text-sm font-medium text-[#94613e]"
            href="/admin/dashboard/products"
          >
            ← Products
          </Link>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">
            {productId ? "Edit product" : "Add product"}
          </h2>
          <p className="mt-1 text-sm text-[#82796b]">
            {productId
              ? "Update product information and publishing status."
              : "Add an item to your Kondapalli collection."}
          </p>
        </div>
        <span className="rounded-full bg-[#f1e8d9] px-3 py-1.5 text-xs font-medium text-[#704a2f]">
          {productId ? "Existing product" : "New product"}
        </span>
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
        <output className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d9e3cf] bg-[#f4f8ef] px-4 py-3 text-sm text-[#536a42]">
          <span>{notice}</span>
          {productId ? (
            <Link
              className="font-semibold underline"
              href={`/admin/dashboard/products/${productId}`}
            >
              View product
            </Link>
          ) : null}
        </output>
      ) : null}

      <section className="rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
        <h3 className="font-semibold">Product information</h3>
        <p className="mt-1 text-sm text-[#8a8174]">
          Provide the name and story behind this toy.
        </p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-medium text-[#5d5549] sm:col-span-2">
            Product name
            <input
              className={inputClass}
              maxLength={160}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              required
              value={form.name}
            />
          </label>
          <label className="text-sm font-medium text-[#5d5549] sm:col-span-2">
            Short description
            <textarea
              className={inputClass}
              maxLength={240}
              onChange={(event) =>
                setForm({ ...form, shortDescription: event.target.value })
              }
              rows={2}
              value={form.shortDescription}
            />
          </label>
          <label className="text-sm font-medium text-[#5d5549] sm:col-span-2">
            Full description
            <textarea
              className={inputClass}
              maxLength={10000}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              rows={5}
              value={form.description}
            />
          </label>
          <div>
            <label className="text-sm font-medium text-[#5d5549]">
              Category
              <select
                className={inputClass}
                onChange={(event) =>
                  setForm({ ...form, categoryId: event.target.value })
                }
                required
                value={form.categoryId}
              >
                <option value="" disabled>
                  Select a category
                </option>
                {categories.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                    {item.isActive ? "" : " (inactive)"}
                  </option>
                ))}
              </select>
            </label>
            {categories.length === 0 ? (
              <Link
                className="mt-2 inline-block text-xs font-medium text-[#94613e]"
                href="/admin/dashboard/categories"
              >
                Create a category first
              </Link>
            ) : null}
          </div>
          <label className="flex items-center gap-3 self-end rounded-xl border border-[#e9e3d8] bg-[#faf7f0] px-4 py-3 text-sm text-[#554c40]">
            <input
              checked={form.isFeatured}
              onChange={(event) =>
                setForm({ ...form, isFeatured: event.target.checked })
              }
              type="checkbox"
            />
            <span>
              <span className="block font-medium">Featured product</span>
              <span className="text-xs text-[#8a8174]">
                Highlight this item in the catalog.
              </span>
            </span>
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
        <h3 className="font-semibold">Pricing and inventory</h3>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <label className="text-sm font-medium text-[#5d5549]">
            Selling price (INR)
            <input
              className={inputClass}
              min="0.01"
              onChange={(event) =>
                setForm({ ...form, price: event.target.value })
              }
              required
              step="0.01"
              type="number"
              value={form.price}
            />
          </label>
          <label className="text-sm font-medium text-[#5d5549]">
            Original price (optional)
            <input
              className={inputClass}
              min={form.price || "0.01"}
              onChange={(event) =>
                setForm({ ...form, originalPrice: event.target.value })
              }
              step="0.01"
              type="number"
              value={form.originalPrice}
            />
          </label>
          <label className="text-sm font-medium text-[#5d5549]">
            Stock quantity
            <input
              className={inputClass}
              min="0"
              onChange={(event) =>
                setForm({ ...form, stock: event.target.value })
              }
              required
              step="1"
              type="number"
              value={form.stock}
            />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">Product images</h3>
            <p className="mt-1 text-sm text-[#8a8174]">
              JPEG, PNG, WebP, or AVIF · up to 5 MB each · maximum 8 images
            </p>
          </div>
          <span className="text-xs text-[#8a8174]">
            {totalImages} / 8 selected
          </span>
        </div>
        <input
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          multiple
          onChange={chooseImages}
          ref={fileInput}
          type="file"
        />
        <button
          className="mt-4 rounded-xl border border-dashed border-[#cdb89e] bg-[#fcf8f0] px-4 py-3 text-sm font-medium text-[#80583b] disabled:cursor-not-allowed disabled:opacity-50"
          disabled={totalImages >= 8}
          onClick={() => fileInput.current?.click()}
          type="button"
        >
          Choose images
        </button>
        {totalImages === 0 ? (
          <p className="mt-4 rounded-xl bg-[#faf7f0] p-4 text-sm text-[#8a8174]">
            Drafts can be saved without images. Publishing requires at least one
            image.
          </p>
        ) : null}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((image, index) => (
            <div
              className="relative aspect-square overflow-hidden rounded-xl border border-[#eee7db] bg-[#f7f2e9]"
              key={image.publicId}
            >
              <Image
                alt={`Product image ${index + 1}`}
                className="object-cover"
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                src={image.url}
                unoptimized
              />
              <button
                aria-label={`Remove image ${index + 1}`}
                className="absolute right-2 top-2 rounded-full bg-[#30251f] px-2.5 py-1 text-xs font-semibold text-white"
                onClick={() => void removeExistingImage(index)}
                type="button"
              >
                Remove
              </button>
            </div>
          ))}
          {selectedImages.map((image, index) => (
            <div
              className="relative aspect-square overflow-hidden rounded-xl border border-[#eee7db] bg-[#f7f2e9]"
              key={image.preview}
            >
              <Image
                alt={`Selected image ${images.length + index + 1} preview`}
                className="object-cover"
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                src={image.preview}
                unoptimized
              />
              <span className="absolute bottom-2 left-2 rounded-full bg-[#fffdf8] px-2 py-1 text-[10px] font-medium text-[#554c40]">
                Preview
              </span>
              <button
                aria-label={`Remove selected image ${images.length + index + 1}`}
                className="absolute right-2 top-2 rounded-full bg-[#30251f] px-2.5 py-1 text-xs font-semibold text-white"
                onClick={() => void removeSelectedImage(index)}
                type="button"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e9e3d8] bg-[#fffdf8] p-4 sm:px-6">
        <p className="text-xs leading-5 text-[#8a8174]">
          Save as a draft to keep this product inactive. Publish when details
          and at least one image are ready.
        </p>
        <div className="flex gap-3">
          <button
            className="rounded-xl border border-[#e5ddcf] px-4 py-2.5 text-sm font-semibold text-[#655746] disabled:opacity-60"
            disabled={isSaving}
            type="submit"
            value="draft"
          >
            {isSaving ? "Saving…" : "Save draft"}
          </button>
          <button
            className="rounded-xl bg-[#a45e3b] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            disabled={isSaving}
            type="submit"
            value="publish"
          >
            {isSaving ? "Saving…" : "Publish product"}
          </button>
        </div>
      </div>
    </form>
  );
}
