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
    const timeoutMs = isLocalMongo && isDemoFallbackEnabled() ? 1500 : 8000;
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
 * Only when ALLOW_DEMO_FALLBACK=true and MongoDB is unreachable, returns null
 * so local preview/testing can fall back to the seeded JSON demo store.
 */
export async function tryConnectDB(): Promise<typeof mongoose | null> {
  try {
    return await connectDB();
  } catch (err) {
    if (isDemoFallbackEnabled()) {
      return null;
    }
    throw err;
  }
}
