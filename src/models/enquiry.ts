import mongoose, { Schema } from "mongoose";

const enquiryMessageSchema = new Schema(
  {
    sender: {
      type: String,
      required: true,
      enum: ["customer", "admin"],
    },
    senderName: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

const enquirySchema = new Schema(
  {
    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    customerEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    status: {
      type: String,
      required: true,
      enum: ["New", "In progress", "Waiting for customer", "Resolved"],
      default: "New",
      index: true,
    },
    messages: { type: [enquiryMessageSchema], required: true },
  },
  { timestamps: true, collection: "enquiries" },
);

enquirySchema.index({ customer: 1, updatedAt: -1 });
enquirySchema.index({ updatedAt: -1 });

export const Enquiry =
  mongoose.models.Enquiry ?? mongoose.model("Enquiry", enquirySchema);
