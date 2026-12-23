import "server-only";

import { Types } from "mongoose";
import { cacheLife, cacheTag } from "next/cache";
import { connectToDatabase } from "@/lib/db";
import { Category } from "@/models/category";
import { Product } from "@/models/product";

export type StoreCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
};

export type StoreProduct = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  originalPrice: number | null;
  stock: number;
  isFeatured: boolean;
  createdAt: string;
  images: { url: string; publicId: string }[];
  category: StoreCategory;
};

export type ProductSort = "newest" | "price-asc" | "price-desc";

export type ProductListing = {
  categories: StoreCategory[];
  products: StoreProduct[];
  total: number;
  page: number;
  pages: number;
};

type ProductQueryResult = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  originalPrice: number | null;
  stock: number;
  isFeatured: boolean;
  createdAt: Date;
  images: { url: string; publicId: string }[];
  category: {
    _id: Types.ObjectId;
    name: string;
    slug: string;
    description?: string;
    image?: string;
  } | null;
};

type CategoryQueryResult = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  image: string;
};

function toCategory(category: CategoryQueryResult): StoreCategory {
  return {
    id: String(category._id),
    name: category.name,
    slug: category.slug,
    description: category.description ?? "",
    image: category.image ?? "",
  };
}

function toProduct(product: ProductQueryResult): StoreProduct | null {
  if (!product.category) return null;
  return {
    id: String(product._id),
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription ?? "",
    description: product.description ?? "",
    price: product.price,
    originalPrice: product.originalPrice ?? null,
    stock: product.stock,
    isFeatured: product.isFeatured,
    createdAt: product.createdAt.toISOString(),
    images: product.images.map((image) => ({
      url: image.url,
      publicId: image.publicId,
    })),
    category: {
      id: String(product.category._id),
      name: product.category.name,
      slug: product.category.slug,
      description: product.category.description ?? "",
      image: product.category.image ?? "",
    },
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function activeCategories(): Promise<StoreCategory[]> {
  const categories = await Category.find({ isActive: true })
    .sort({ name: 1 })
    .select("name slug description image")
    .lean<CategoryQueryResult[]>();
  return categories.map(toCategory);
}

const PRODUCT_CARD_FIELDS =
  "name slug shortDescription description price originalPrice stock isFeatured createdAt images category";

export async function getHomeCatalog(): Promise<{
  categories: StoreCategory[];
  featured: StoreProduct[];
  arrivals: StoreProduct[];
}> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("storefront-catalog");

  await connectToDatabase();
  const categories = await activeCategories();
  const categoryIds = categories.map(
    (category) => new Types.ObjectId(category.id),
  );

  if (categoryIds.length === 0) {
    return { categories, featured: [], arrivals: [] };
  }

  const baseFilter = { isActive: true, category: { $in: categoryIds } };
  const [featuredResults, arrivalResults] = await Promise.all([
    Product.find({ ...baseFilter, isFeatured: true })
      .sort({ createdAt: -1, _id: -1 })
      .limit(4)
      .select(PRODUCT_CARD_FIELDS)
      .populate("category", "name slug description image")
      .lean<ProductQueryResult[]>(),
    Product.find(baseFilter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(4)
      .select(PRODUCT_CARD_FIELDS)
      .populate("category", "name slug description image")
      .lean<ProductQueryResult[]>(),
  ]);

  return {
    categories,
    featured: featuredResults.map(toProduct).filter(isProduct),
    arrivals: arrivalResults.map(toProduct).filter(isProduct),
  };
}

export async function getStorefrontCategories(): Promise<StoreCategory[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("storefront-catalog");

  await connectToDatabase();
  return activeCategories();
}

export async function getProductListing({
  page,
  pageSize,
  search,
  categorySlug,
  sort,
}: {
  page: number;
  pageSize: number;
  search: string;
  categorySlug: string;
  sort: ProductSort;
}): Promise<ProductListing> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("storefront-catalog");

  await connectToDatabase();
  const categories = await activeCategories();
  let categoryIds = categories.map(
    (category) => new Types.ObjectId(category.id),
  );

  if (categorySlug) {
    const selected = categories.find(
      (category) => category.slug === categorySlug,
    );
    categoryIds = selected ? [new Types.ObjectId(selected.id)] : [];
  }

  const filter: Record<string, unknown> = {
    isActive: true,
    category: { $in: categoryIds },
  };
  if (search) filter.name = new RegExp(escapeRegex(search), "i");

  if (categoryIds.length === 0) {
    return { categories, products: [], total: 0, page: 1, pages: 0 };
  }

  const sortFields: Record<string, 1 | -1> =
    sort === "price-asc"
      ? { price: 1 as const, _id: 1 as const }
      : sort === "price-desc"
        ? { price: -1 as const, _id: 1 as const }
        : { createdAt: -1 as const, _id: -1 as const };
  const total = await Product.countDocuments(filter);
  const pages = Math.ceil(total / pageSize);
  const resolvedPage = pages > 0 ? Math.min(page, pages) : 1;
  const results =
    total === 0
      ? []
      : await Product.find(filter)
          .sort(sortFields)
          .skip((resolvedPage - 1) * pageSize)
          .limit(pageSize)
          .select(PRODUCT_CARD_FIELDS)
          .populate("category", "name slug description image")
          .lean<ProductQueryResult[]>();
  const products = results.map(toProduct).filter(isProduct);
  return {
    categories,
    products,
    total,
    page: resolvedPage,
    pages,
  };
}

export async function getCategoryBySlug(
  slug: string,
): Promise<StoreCategory | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("storefront-catalog");

  await connectToDatabase();
  const category = await Category.findOne({ slug, isActive: true })
    .select("name slug description image")
    .lean<CategoryQueryResult | null>();
  return category ? toCategory(category) : null;
}

export async function getProductBySlug(
  slug: string,
): Promise<StoreProduct | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("storefront-catalog");

  await connectToDatabase();
  const product = await Product.findOne({ slug, isActive: true })
    .select(PRODUCT_CARD_FIELDS)
    .populate({
      path: "category",
      match: { isActive: true },
      select: "name slug description image",
    })
    .lean<ProductQueryResult | null>();
  return product ? toProduct(product) : null;
}

export async function getCategoryProducts(
  categorySlug: string,
  page: number,
  pageSize: number,
): Promise<ProductListing> {
  return getProductListing({
    page,
    pageSize,
    search: "",
    categorySlug,
    sort: "newest",
  });
}

export async function getRelatedProducts(
  categorySlug: string,
  excludedProductId: string,
): Promise<StoreProduct[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("storefront-catalog");

  await connectToDatabase();
  const category = await Category.findOne({
    slug: categorySlug,
    isActive: true,
  })
    .select("_id")
    .lean<{ _id: Types.ObjectId } | null>();
  if (!category) return [];

  const products = await Product.find({
    category: category._id,
    isActive: true,
    _id: { $ne: new Types.ObjectId(excludedProductId) },
  })
    .sort({ isFeatured: -1, createdAt: -1, _id: -1 })
    .limit(4)
    .select(PRODUCT_CARD_FIELDS)
    .populate("category", "name slug description image")
    .lean<ProductQueryResult[]>();
  return products.map(toProduct).filter(isProduct);
}

function isProduct(product: StoreProduct | null): product is StoreProduct {
  return product !== null;
}
