import mongoose, { Schema } from "mongoose";

const adminSchema = new Schema(
  {
    _id: { type: String, default: "admin" },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true, collection: "admins" },
);

export const Admin =
  mongoose.models.Admin ?? mongoose.model("Admin", adminSchema);
