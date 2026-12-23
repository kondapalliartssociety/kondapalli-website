import { headers } from "next/headers";
import { connectToDatabase } from "@/lib/db";

export async function GET(): Promise<Response> {
  await headers();

  try {
    const mongoose = await connectToDatabase();
    const database = mongoose.connection.db;

    if (!database) {
      throw new Error("MongoDB connection is not ready.");
    }

    await database.admin().ping();

    return Response.json({ status: "ok", database: "connected" });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error(`MongoDB health check failed (${errorType})`);

    return Response.json(
      {
        status: "error",
        error:
          "MongoDB connection failed. Check MONGODB_URI and MongoDB network access.",
      },
      { status: 503 },
    );
  }
}
