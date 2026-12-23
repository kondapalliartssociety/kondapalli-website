import nextEnv from "@next/env";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const ADMIN_ID = "admin";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isDuplicateKeyError(error) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

async function initializeAdmin() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!uri || !dbName || !email || !password) {
    throw new Error(
      "Set MONGODB_URI, MONGODB_DB_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD before initialization.",
    );
  }

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }

  if (
    Array.from(password).length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error(
      "ADMIN_PASSWORD must be at least 12 characters and no more than 72 UTF-8 bytes.",
    );
  }

  const isProduction = process.env.NODE_ENV === "production";
  if (
    (isProduction && dbName.toLowerCase() === "development") ||
    (!isProduction && dbName.toLowerCase() !== "development")
  ) {
    throw new Error(
      "Admin initialization refused: use the development database outside production and a separate database in production.",
    );
  }

  try {
    await mongoose.connect(uri, { dbName, bufferCommands: false });
    const admins = mongoose.connection.collection("admins");
    const existingAdmin = await admins.findOne({ _id: ADMIN_ID });

    if (existingAdmin) {
      console.log(
        "An admin is already initialized. Existing credentials were left unchanged.",
      );
      return;
    }

    const now = new Date();
    const passwordHash = await bcrypt.hash(password, 12);

    try {
      await admins.insertOne({
        _id: ADMIN_ID,
        email,
        passwordHash,
        createdAt: now,
        updatedAt: now,
      });
      console.log("Admin account initialized.");
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        console.log(
          "An admin is already initialized. Existing credentials were left unchanged.",
        );
        return;
      }
      throw error;
    }
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

try {
  await initializeAdmin();
} catch (error) {
  const errorType = error instanceof Error ? error.name : "Unknown error";
  const message =
    error instanceof Error && error.name === "Error"
      ? error.message
      : "Check MongoDB connectivity and server configuration.";
  console.error(`Admin initialization failed (${errorType}): ${message}`);
  process.exitCode = 1;
}
