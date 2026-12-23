import { Types } from "mongoose";
import { isRecord } from "@/lib/admin-api";

export type CategoryInput = {
  name: string;
  description: string;
  image: string;
  isActive: boolean;
};

export type ProductImageInput = { url: string; publicId: string };

export type ProductInput = {
  name: string;
  shortDescription: string;
  description: string;
  price: number;
  originalPrice: number | null;
  categoryId: string;
  images: ProductImageInput[];
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
};

export function parseCategoryInput(value: unknown): CategoryInput | null {
  if (!isRecord(value)) return null;
  const { name, description, image, isActive } = value;
  if (
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 100 ||
    (description !== undefined &&
      (typeof description !== "string" || description.length > 1000)) ||
    (image !== undefined && typeof image !== "string") ||
    (isActive !== undefined && typeof isActive !== "boolean")
  ) {
    return null;
  }
  const cleanImage = typeof image === "string" ? image.trim() : "";
  if (cleanImage) {
    try {
      if (new URL(cleanImage).protocol !== "https:") return null;
    } catch {
      return null;
    }
  }
  return {
    name: name.trim(),
    description: typeof description === "string" ? description.trim() : "",
    image: cleanImage,
    isActive: typeof isActive === "boolean" ? isActive : true,
  };
}

function isCloudinaryUrl(value: string, publicId: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.includes("/kondapalli/products/") &&
      url.pathname.includes(publicId)
    );
  } catch {
    return false;
  }
}

export function parseProductInput(value: unknown): ProductInput | null {
  if (!isRecord(value)) return null;
  const {
    name,
    shortDescription,
    description,
    price,
    originalPrice,
    categoryId,
    images,
    stock,
    isFeatured,
    isActive,
  } = value;
  if (!Array.isArray(images) || images.length > 8) return null;
  const cleanImages: ProductImageInput[] = [];
  for (const image of images) {
    if (
      !isRecord(image) ||
      typeof image.url !== "string" ||
      typeof image.publicId !== "string" ||
      !image.publicId.startsWith("kondapalli/products/") ||
      image.publicId.length > 200 ||
      !isCloudinaryUrl(image.url, image.publicId)
    ) {
      return null;
    }
    cleanImages.push({ url: image.url, publicId: image.publicId });
  }
  if (
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 160 ||
    (shortDescription !== undefined &&
      (typeof shortDescription !== "string" ||
        shortDescription.length > 240)) ||
    (description !== undefined &&
      (typeof description !== "string" || description.length > 10000)) ||
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price <= 0 ||
    (originalPrice !== undefined &&
      originalPrice !== null &&
      (typeof originalPrice !== "number" ||
        !Number.isFinite(originalPrice) ||
        originalPrice < price)) ||
    typeof categoryId !== "string" ||
    !Types.ObjectId.isValid(categoryId) ||
    typeof stock !== "number" ||
    !Number.isSafeInteger(stock) ||
    stock < 0 ||
    (isFeatured !== undefined && typeof isFeatured !== "boolean") ||
    (isActive !== undefined && typeof isActive !== "boolean")
  ) {
    return null;
  }

  return {
    name: name.trim(),
    shortDescription:
      typeof shortDescription === "string" ? shortDescription.trim() : "",
    description: typeof description === "string" ? description.trim() : "",
    price,
    originalPrice: typeof originalPrice === "number" ? originalPrice : null,
    categoryId,
    images: cleanImages,
    stock,
    isFeatured: isFeatured === true,
    isActive: isActive === true,
  };
}

export function slugify(value: string): string {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "item"
  );
}
