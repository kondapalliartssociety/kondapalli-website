import { Types } from "mongoose";
import {
  isDuplicateKeyError,
  requireAdmin,
  serverError,
} from "@/lib/admin-api";
import {
  cloudinary,
  cloudinaryConfigured,
  configureCloudinary,
} from "@/lib/cloudinary";
import { invalidateStorefrontCatalog } from "@/lib/storefront-cache";
import { Category } from "@/models/category";
import { Product } from "@/models/product";
import { parseProductInput, slugify } from "@/validations/catalog";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }
    const product = await Product.findById(id)
      .populate("category", "name")
      .lean();
    if (!product)
      return Response.json({ error: "Product not found." }, { status: 404 });
    return Response.json({ product });
  } catch (error) {
    return serverError("Product lookup failed", error);
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  try {
    const denied = await requireAdmin(request, true);
    if (denied) return denied;
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }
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
    const existing = await Product.findById(id).select("images");
    if (!existing)
      return Response.json({ error: "Product not found." }, { status: 404 });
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
    while (await Product.exists({ slug, _id: { $ne: id } })) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const previousImageIds: string[] = existing.images.map(
      (image: { publicId: string }) => image.publicId,
    );
    const nextImageIds = new Set(input.images.map((image) => image.publicId));
    const removedImageIds: string[] = previousImageIds.filter(
      (publicId: string) => !nextImageIds.has(publicId),
    );
    const product = await Product.findByIdAndUpdate(
      id,
      {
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
      },
      { new: true, runValidators: true },
    )
      .populate("category", "name")
      .lean();
    if (!product)
      return Response.json({ error: "Product not found." }, { status: 404 });
    invalidateStorefrontCatalog();

    let imageCleanupPending = false;
    if (removedImageIds.length > 0) {
      if (cloudinaryConfigured()) {
        try {
          configureCloudinary();
          const results = await cloudinary.api.delete_resources(
            removedImageIds,
            {
              resource_type: "image",
            },
          );
          imageCleanupPending = removedImageIds.some(
            (publicId: string) =>
              results.deleted?.[publicId] !== "deleted" &&
              results.deleted?.[publicId] !== "not found",
          );
        } catch (error) {
          const errorType =
            error instanceof Error ? error.name : "Unknown error";
          console.error(`Removed product image cleanup failed (${errorType})`);
          imageCleanupPending = true;
        }
      } else {
        imageCleanupPending = true;
      }
    }

    return Response.json({ product, imageCleanupPending });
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
    return serverError("Product update failed", error);
  }
}

export async function DELETE(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  try {
    const denied = await requireAdmin(request, true);
    if (denied) return denied;
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true, runValidators: true },
    )
      .select("_id")
      .lean();
    if (!product)
      return Response.json({ error: "Product not found." }, { status: 404 });
    invalidateStorefrontCatalog();
    return Response.json({
      success: true,
      message:
        "Product deactivated. Its history and images have been preserved.",
    });
  } catch (error) {
    return serverError("Product deactivation failed", error);
  }
}
