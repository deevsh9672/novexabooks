#!/usr/bin/env node
/**
 * Backup integrity verification & non-destructive restore script.
 * Pass `--verify-only` to validate a backup file, or `--apply` to restore collections.
 * Usage: node deploy/restore-db.mjs <backup-json-path> [--verify-only|--apply]
 */
import fs from "fs";
import mongoose from "mongoose";

function loadEnvFile(p) {
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (m) {
      let val = m[2].trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[m[1]]) process.env[m[1]] = val;
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const backupFile = process.argv[2];
const mode = process.argv[3] || "--verify-only";

if (!backupFile || !fs.existsSync(backupFile)) {
  console.error("Usage: node deploy/restore-db.mjs <backup-json-path> [--verify-only|--apply]");
  process.exit(1);
}

const raw = fs.readFileSync(backupFile, "utf8");
const parsed = JSON.parse(raw);
if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
  console.error("Invalid backup format.");
  process.exit(1);
}

const summary = {};
for (const [col, docs] of Object.entries(parsed)) {
  if (!Array.isArray(docs)) {
    console.error(`Invalid collection array for ${col}`);
    process.exit(1);
  }
  summary[col] = docs.length;
}

if (mode === "--verify-only") {
  console.log("RESTORE_DRY_RUN_PASS:", JSON.stringify(summary));
  process.exit(0);
}

if (mode !== "--apply") {
  console.error("Specify --verify-only or --apply");
  process.exit(1);
}

const uri = (process.env.MONGODB_URI || "").trim();
if (!uri) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
const db = mongoose.connection.db;
for (const [colName, docs] of Object.entries(parsed)) {
  if (!docs.length) continue;
  const col = db.collection(colName);
  const ops = docs.map((doc) => ({
    replaceOne: {
      filter: { _id: doc._id },
      replacement: doc,
      upsert: true,
    },
  }));
  await col.bulkWrite(ops, { ordered: false });
}
console.log("RESTORE_APPLY_PASS:", JSON.stringify(summary));
await mongoose.disconnect();
