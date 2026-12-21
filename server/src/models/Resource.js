import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    provider: {
      type: String,
      required: true,
      enum: ["AWS", "Azure", "GCP", "Other"],
    },
    region: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    type: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    environment: {
      type: String,
      required: true,
      enum: ["development", "staging", "production"],
      default: "development",
    },
    status: {
      type: String,
      required: true,
      enum: ["active", "inactive", "maintenance"],
      default: "active",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true },
);

resourceSchema.index({ status: 1, environment: 1, provider: 1 });
resourceSchema.index({ name: "text", type: "text", region: "text" });

export default mongoose.model("Resource", resourceSchema);
