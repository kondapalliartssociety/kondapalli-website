import {
  isDuplicateKeyError,
  requireAdmin,
  serverError,
} from "@/lib/admin-api";
import { invalidateStorefrontCatalog } from "@/lib/storefront-cache";
import { Category } from "@/models/category";
import { parseCategoryInput, slugify } from "@/validations/catalog";

export async function GET(request: Request): Promise<Response> {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const url = new URL(request.url);
    const includeInactive = url.searchParams.get("all") === "true";
    const categories = await Category.find(
      includeInactive ? {} : { isActive: true },
    )
      .sort({ name: 1 })
      .select("name slug description image isActive createdAt updatedAt")
      .lean();
    return Response.json({ categories });
  } catch (error) {
    return serverError("Category listing failed", error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = await requireAdmin(request, true);
    if (denied) return denied;
    const body: unknown = await request.json();
    const input = parseCategoryInput(body);
    if (!input) {
      return Response.json(
        { error: "Check the category details and try again." },
        { status: 400 },
      );
    }

    const nameKey = input.name.toLocaleLowerCase("en-US");
    if (await Category.exists({ nameKey })) {
      return Response.json(
        { error: "A category with this name already exists." },
        { status: 409 },
      );
    }

    const baseSlug = slugify(input.name);
    let slug = baseSlug;
    let suffix = 2;
    while (await Category.exists({ slug })) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const category = await Category.create({ ...input, nameKey, slug });
    invalidateStorefrontCatalog();
    return Response.json({ category }, { status: 201 });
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
    return serverError("Category creation failed", error);
  }
}
