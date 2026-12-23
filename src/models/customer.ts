import mongoose, { Schema } from "mongoose";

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
  },
  { timestamps: true, collection: "customers" },
);

export const Customer =
  mongoose.models.Customer ?? mongoose.model("Customer", customerSchema);
