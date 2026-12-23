import { Types } from "mongoose";
import {
  isDuplicateKeyError,
  requireAdmin,
  serverError,
} from "@/lib/admin-api";
import { invalidateStorefrontCatalog } from "@/lib/storefront-cache";
import { Category } from "@/models/category";
import { Product } from "@/models/product";
import { parseProductInput, slugify } from "@/validations/catalog";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request): Promise<Response> {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const url = new URL(request.url);
    const page = Number(url.searchParams.get("page") ?? 1);
    const limit = Number(url.searchParams.get("limit") ?? 12);
    const search = (url.searchParams.get("search") ?? "").trim().slice(0, 100);
    const categoryId = url.searchParams.get("category") ?? "";
    const status = url.searchParams.get("status") ?? "all";

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 50 ||
      (categoryId && !Types.ObjectId.isValid(categoryId)) ||
      !["all", "active", "inactive"].includes(status)
    ) {
      return Response.json(
        { error: "Invalid product filters." },
        { status: 400 },
      );
    }

    const filter: Record<string, unknown> = {};
    if (categoryId) filter.category = categoryId;
    if (status !== "all") filter.isActive = status === "active";
    if (search) {
      const pattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: pattern }, { shortDescription: pattern }];
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("category", "name")
        .select(
          "name slug images price originalPrice category stock isFeatured isActive createdAt updatedAt",
        )
        .lean(),
      Product.countDocuments(filter),
    ]);

    return Response.json({
      products,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return serverError("Product listing failed", error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = await requireAdmin(request, true);
    if (denied) return denied;
    const input = parseProductInput(await request.json());
    if (!input) {
      return Response.json(
        { error: "Check the product details and try again." },
        { status: 400 },
      );
    }
    if (input.isActive && input.images.length === 0) {
      return Response.json(
        { error: "Add at least one product image before publishing." },
        { status: 400 },
      );
    }
    const category = await Category.findById(input.categoryId).select(
      "isActive",
    );
    if (!category) {
      return Response.json(
        { error: "Choose an existing category." },
        { status: 400 },
      );
    }
    if (input.isActive && !category.isActive) {
      return Response.json(
        { error: "Activate the category before publishing this product." },
        { status: 400 },
      );
    }

    const baseSlug = slugify(input.name);
    let slug = baseSlug;
    let suffix = 2;
    while (await Product.exists({ slug })) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    const product = await Product.create({
      name: input.name,
      slug,
      shortDescription: input.shortDescription,
      description: input.description,
      price: input.price,
      originalPrice: input.originalPrice,
      category: input.categoryId,
      images: input.images,
      stock: input.stock,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
    });
    invalidateStorefrontCatalog();
    return Response.json({ product }, { status: 201 });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return Response.json(
        { error: "A product with this slug already exists." },
        { status: 409 },
      );
    }
    if (error instanceof SyntaxError) {
      return Response.json(
        { error: "Enter valid product details." },
        { status: 400 },
      );
    }
    return serverError("Product creation failed", error);
  }
}
