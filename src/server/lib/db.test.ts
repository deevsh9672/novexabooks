import { afterEach, describe, expect, it } from "vitest";
import { tryConnectDB } from "./db";

describe("database connection resilience", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("returns null cleanly instead of throwing ECONNREFUSED when MONGODB_URI is unset", async () => {
    delete process.env.MONGODB_URI;
    delete process.env.ALLOW_DEMO_FALLBACK;
    const conn = await tryConnectDB();
    expect(conn).toBeNull();
  });

  it("falls back cleanly in production when MONGODB_URI points to an unreachable localhost", async () => {
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27999/sovereign_ebook";
    process.env.ALLOW_DEMO_FALLBACK = "false";
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    const conn = await tryConnectDB();
    expect(conn).toBeNull();
  });
});
