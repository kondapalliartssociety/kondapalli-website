import mongoose, { Schema } from "mongoose";

const shippingAddressSchema = new Schema(
  {
    label: { type: String, trim: true, maxlength: 40, default: "Home" },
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
  { timestamps: true },
);

const customerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phoneNumber: { type: String, trim: true, default: "", maxlength: 24 },
    passwordHash: { type: String, select: false },
    googleSub: { type: String, unique: true, sparse: true, select: false },
    profileComplete: { type: Boolean, default: false, required: true },
    shippingAddresses: { type: [shippingAddressSchema], default: [] },
  },
  { timestamps: true, collection: "customers" },
);

export const Customer =
  mongoose.models.Customer ?? mongoose.model("Customer", customerSchema);
