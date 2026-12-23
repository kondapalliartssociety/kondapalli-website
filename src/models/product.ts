import mongoose, { Schema } from "mongoose";

const productImageSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false },
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true },
    shortDescription: { type: String, trim: true, maxlength: 240, default: "" },
    description: { type: String, trim: true, maxlength: 10000, default: "" },
    price: { type: Number, required: true, min: 0.01 },
    originalPrice: { type: Number, min: 0.01, default: null },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    images: { type: [productImageSchema], default: [] },
    stock: { type: Number, required: true, min: 0, validate: Number.isInteger },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "products" },
);

productSchema.index({
  name: "text",
  shortDescription: "text",
  description: "text",
});

export const Product =
  mongoose.models.Product ?? mongoose.model("Product", productSchema);
