#!/usr/bin/env node
/**
 * Safe MongoDB backup script (never prints connection strings or secrets).
 * Usage: node deploy/backup-db.mjs [output-dir]
 */
import fs from "fs";
import path from "path";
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

const outDir =
  process.argv[2] ||
  path.resolve(process.cwd(), "..", "backups", `novexabooks-${Date.now()}`);
fs.mkdirSync(outDir, { recursive: true });

const uri = (process.env.MONGODB_URI || "").trim();
if (!uri) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
const db = mongoose.connection.db;
const collections = await db.listCollections().toArray();
const dump = {};
const counts = {};

for (const col of collections) {
  const docs = await db.collection(col.name).find({}).toArray();
  dump[col.name] = docs;
  counts[col.name] = docs.length;
}

const backupFile = path.join(outDir, "mongodb-backup.json");
fs.writeFileSync(backupFile, JSON.stringify(dump, null, 2), { mode: 0o600 });
console.log("Backup complete:", backupFile);
console.log("Collections:", JSON.stringify(counts));
await mongoose.disconnect();
