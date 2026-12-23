import mongoose, { Schema } from "mongoose";

const cartItemSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
  },
  { _id: false },
);

const customerCartSchema = new Schema(
  {
    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      unique: true,
    },
    items: { type: [cartItemSchema], default: [] },
    revision: { type: Number, default: 0, required: true },
    processedGuestCartIds: { type: [String], default: [] },
  },
  { timestamps: true, collection: "customerCarts" },
);

export const CustomerCart =
  mongoose.models.CustomerCart ??
  mongoose.model("CustomerCart", customerCartSchema);
