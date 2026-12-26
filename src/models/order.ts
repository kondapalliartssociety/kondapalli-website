import mongoose, { Schema } from "mongoose";

const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, trim: true, maxlength: 200 },
    imageUrl: { type: String, default: null },
    price: { type: Number, required: true, min: 0 },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
  },
  { _id: false },
);

const orderAddressSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 40 },
    buildingStreet: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    locality: { type: String, required: true, trim: true, maxlength: 120 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    postalCode: { type: String, required: true, trim: true, maxlength: 6 },
    landmark: { type: String, trim: true, maxlength: 120, default: "" },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, required: true, maxlength: 80 },
    cartRevision: { type: Number, required: true, min: 0 },
    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },
    customerSnapshot: {
      name: { type: String, required: true, trim: true, maxlength: 120 },
      email: { type: String, required: true, trim: true, lowercase: true },
      phoneNumber: { type: String, required: true, trim: true, maxlength: 24 },
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: (items: unknown[]) => items.length > 0,
    },
    shippingAddress: { type: orderAddressSchema, required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryCharge: { type: Number, required: true, min: 0, default: 0 },
    discount: { type: Number, required: true, min: 0, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      required: true,
      enum: [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      default: "Pending",
      index: true,
    },
    paymentMethod: { type: String, default: "unselected" },
    paymentStatus: {
      type: String,
      required: true,
      enum: ["Pending", "Paid", "Failed", "Refunded"],
      default: "Pending",
    },
  },
  { timestamps: true, collection: "orders" },
);

orderSchema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });
orderSchema.index({ createdAt: -1 });

export const Order =
  mongoose.models.Order ?? mongoose.model("Order", orderSchema);
