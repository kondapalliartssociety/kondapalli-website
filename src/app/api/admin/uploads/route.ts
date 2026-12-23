import { Readable } from "node:stream";
import type { UploadApiResponse } from "cloudinary";
import { isRecord, requireAdmin, serverError } from "@/lib/admin-api";
import { cloudinary, configureCloudinary } from "@/lib/cloudinary";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const allowedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const productFolderPrefix = "kondapalli/products/";

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = await requireAdmin(request, true);
    if (denied) return denied;
    if (!configureCloudinary()) {
      return Response.json(
        {
          error:
            "Image uploads are unavailable. Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET on the server.",
        },
        { status: 503 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return Response.json(
        { error: "Choose an image file to upload." },
        { status: 400 },
      );
    }
    if (!allowedTypes.has(file.type)) {
      return Response.json(
        { error: "Use a JPEG, PNG, WebP, or AVIF image." },
        { status: 400 },
      );
    }
    if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
      return Response.json(
        { error: "Each image must be smaller than 5 MB." },
        { status: 400 },
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    let uploaded: UploadApiResponse;
    try {
      uploaded = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "kondapalli/products",
            resource_type: "image",
            allowed_formats: ["jpg", "jpeg", "png", "webp", "avif"],
            transformation: [{ quality: "auto", fetch_format: "auto" }],
          },
          (error, result) => {
            if (error) reject(error);
            else if (result) resolve(result);
            else
              reject(new Error("Cloudinary returned an empty upload result."));
          },
        );
        Readable.from([bytes]).pipe(stream);
      });
    } catch (error) {
      const errorType = error instanceof Error ? error.name : "Unknown error";
      console.error(`Cloudinary image upload failed (${errorType})`);
      return Response.json(
        {
          error:
            "Cloudinary could not upload this image. Check the image and server Cloudinary setup, then try again.",
        },
        { status: 502 },
      );
    }

    if (
      !uploaded.secure_url ||
      !uploaded.public_id.startsWith(productFolderPrefix)
    ) {
      return Response.json(
        { error: "The image provider returned an invalid image." },
        { status: 502 },
      );
    }
    return Response.json(
      { image: { url: uploaded.secure_url, publicId: uploaded.public_id } },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof TypeError) {
      return Response.json(
        { error: "Upload a valid image file." },
        { status: 400 },
      );
    }
    return serverError("Product image upload failed", error);
  }
}

export async function DELETE(request: Request): Promise<Response> {
  try {
    const denied = await requireAdmin(request, true);
    if (denied) return denied;
    if (!configureCloudinary()) {
      return Response.json(
        {
          error:
            "Image removal is unavailable. Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET on the server.",
        },
        { status: 503 },
      );
    }

    const body: unknown = await request.json();
    const publicId = isRecord(body) ? body.publicId : null;
    if (
      typeof publicId !== "string" ||
      !publicId.startsWith(productFolderPrefix) ||
      publicId.length > 200
    ) {
      return Response.json(
        { error: "Choose a valid product image." },
        { status: 400 },
      );
    }
    let result: { result: string };
    try {
      result = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        invalidate: true,
      });
    } catch (error) {
      const errorType = error instanceof Error ? error.name : "Unknown error";
      console.error(`Cloudinary image removal failed (${errorType})`);
      return Response.json(
        { error: "Cloudinary could not remove this image. Please try again." },
        { status: 502 },
      );
    }
    if (result.result !== "ok" && result.result !== "not found") {
      return Response.json(
        { error: "The image could not be removed from Cloudinary." },
        { status: 502 },
      );
    }
    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json(
        { error: "Enter valid image details." },
        { status: 400 },
      );
    }
    return serverError("Product image removal failed", error);
  }
}
