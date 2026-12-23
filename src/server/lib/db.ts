import mongoose from "mongoose";
import { serverEnv } from "./env";
import { isDemoFallbackEnabled } from "./demo-store";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.__mongooseCache ?? {
  conn: null,
  promise: null,
};

global.__mongooseCache = cached;

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const isLocalMongo = /127\.0\.0\.1|localhost/i.test(serverEnv.mongodbUri);
    const timeoutMs = isLocalMongo ? 1500 : 8000;
    cached.promise = mongoose
      .connect(serverEnv.mongodbUri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: timeoutMs,
        connectTimeoutMS: timeoutMs,
      })
      .then((m) => m);
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

/**
 * Returns a live Mongoose connection if available.
 * Falls back cleanly to the local JSON store when ALLOW_DEMO_FALLBACK=true,
 * when MONGODB_URI is not configured yet, or when a localhost URI is unreachable
 * in a hosted production environment.
 */
export async function tryConnectDB(): Promise<typeof mongoose | null> {
  const rawUri = (process.env.MONGODB_URI || "").trim();
  const isLocalUri = !rawUri || /127\.0\.0\.1|localhost/i.test(rawUri);

  if (!rawUri && process.env.ALLOW_DEMO_FALLBACK !== "false") {
    return null;
  }

  try {
    return await connectDB();
  } catch (err) {
    if (
      isDemoFallbackEnabled() ||
      (isLocalUri && process.env.NODE_ENV === "production")
    ) {
      console.warn(
        "[db] MongoDB unreachable (using local JSON store fallback). Set MONGODB_URI to your MongoDB Atlas connection string for cloud persistence."
      );
      return null;
    }
    throw err;
  }
}
