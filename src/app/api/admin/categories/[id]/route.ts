import { Types } from "mongoose";
import {
  isDuplicateKeyError,
  requireAdmin,
  serverError,
} from "@/lib/admin-api";
import { invalidateStorefrontCatalog } from "@/lib/storefront-cache";
import { Category } from "@/models/category";
import { Product } from "@/models/product";
import { parseCategoryInput, slugify } from "@/validations/catalog";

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
      return Response.json({ error: "Category not found." }, { status: 404 });
    }
    const category = await Category.findById(id).select("-nameKey").lean();
    if (!category)
      return Response.json({ error: "Category not found." }, { status: 404 });
    invalidateStorefrontCatalog();
    return Response.json({ category });
  } catch (error) {
    return serverError("Category lookup failed", error);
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
      return Response.json({ error: "Category not found." }, { status: 404 });
    }
    const input = parseCategoryInput(await request.json());
    if (!input) {
      return Response.json(
        { error: "Check the category details and try again." },
        { status: 400 },
      );
    }
    const nameKey = input.name.toLocaleLowerCase("en-US");
    if (await Category.exists({ nameKey, _id: { $ne: id } })) {
      return Response.json(
        { error: "A category with this name already exists." },
        { status: 409 },
      );
    }

    const baseSlug = slugify(input.name);
    let slug = baseSlug;
    let suffix = 2;
    while (await Category.exists({ slug, _id: { $ne: id } })) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    const category = await Category.findByIdAndUpdate(
      id,
      { ...input, nameKey, slug },
      { new: true, runValidators: true },
    )
      .select("-nameKey")
      .lean();
    if (!category)
      return Response.json({ error: "Category not found." }, { status: 404 });
    return Response.json({ category });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return Response.json(
        { error: "A category with this name or slug already exists." },
        { status: 409 },
      );
    }
    if (error instanceof SyntaxError) {
      return Response.json(
        { error: "Enter valid category details." },
        { status: 400 },
      );
    }
    return serverError("Category update failed", error);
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
      return Response.json({ error: "Category not found." }, { status: 404 });
    }
    if (!(await Category.exists({ _id: id }))) {
      return Response.json({ error: "Category not found." }, { status: 404 });
    }
    const productCount = await Product.countDocuments({ category: id });
    if (productCount > 0) {
      return Response.json(
        {
          error:
            "This category has products. Move or remove those products before deleting it.",
        },
        { status: 409 },
      );
    }
    await Category.findByIdAndDelete(id);
    invalidateStorefrontCatalog();
    return Response.json({ success: true });
  } catch (error) {
    return serverError("Category deletion failed", error);
  }
}
