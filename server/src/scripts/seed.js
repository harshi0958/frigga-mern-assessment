import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import Incident from "../models/Incident.js";
import Resource from "../models/Resource.js";
import User from "../models/User.js";
import { assertLocalMongoUri } from "./localMongoUri.js";

try {
  const mongoUri = process.env.MONGO_URI;
  assertLocalMongoUri(mongoUri);
  await connectDatabase(mongoUri);
  const passwordHash = await bcrypt.hash("Demo123!", 12);
  const user = await User.findOneAndUpdate(
    { email: "demo@frigga.cloud" },
    {
      $set: { name: "Demo Admin", role: "admin" },
      $setOnInsert: { passwordHash },
    },
    { upsert: true, new: true, runValidators: true },
  );
  const resource = await Resource.findOneAndUpdate(
    { name: "Production API", owner: user._id },
    {
      $setOnInsert: {
        provider: "AWS",
        region: "us-east-1",
        type: "Compute",
        environment: "production",
        status: "active",
        tags: ["api", "production"],
      },
    },
    { upsert: true, new: true, runValidators: true },
  );
  await Incident.findOneAndUpdate(
    { title: "Elevated API latency", reporter: user._id },
    {
      $setOnInsert: {
        severity: "high",
        status: "investigating",
        description: "API response times are above the expected threshold.",
        resource: resource._id,
      },
    },
    { upsert: true, new: true, runValidators: true },
  );
  console.log("Seed complete. Demo account: demo@frigga.cloud / Demo123!");
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
