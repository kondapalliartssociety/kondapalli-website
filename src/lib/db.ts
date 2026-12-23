import "server-only";

import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached = globalThis.mongooseCache ?? { conn: null, promise: null };
globalThis.mongooseCache = cached;

export async function connectToDatabase(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME;

  if (!uri) {
    throw new Error("Missing required environment variable: MONGODB_URI");
  }

  if (!dbName) {
    throw new Error("Missing required environment variable: MONGODB_DB_NAME");
  }

  const isProduction = process.env.NODE_ENV === "production";
  if (
    (isProduction && dbName.toLowerCase() === "development") ||
    (!isProduction && dbName.toLowerCase() !== "development")
  ) {
    throw new Error(
      "MONGODB_DB_NAME must use the development database outside production and a separate database in production.",
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, { bufferCommands: false, dbName })
      .then((instance) => instance)
      .catch((error: unknown) => {
        cached.promise = null;
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
