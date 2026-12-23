import mongoose, { Schema } from "mongoose";

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    nameKey: { type: String, required: true, unique: true, select: false },
    slug: { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    image: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "categories" },
);

export const Category =
  mongoose.models.Category ?? mongoose.model("Category", categorySchema);
