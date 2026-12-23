// TEST DATABASE ONLY. Drops every collection of the database in MONGODB_URI and re-imports
// ../database/atlas-data/*.json (Extended JSON, so {"$date": ...} becomes a real Date).
// Refuses to run unless the database name ends with "_test".
// Uses deleteMany per collection (no dropDatabase), so a normal readWrite Atlas user is enough.   npm run db:reset-test [-- --dry]
// This is NOT a production seed. Production has its own database and users.
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { EJSON } = require("bson");
require("dotenv").config();

const dryRun = process.argv.includes("--dry");
const dir = path.join(__dirname, "..", "..", "database", "atlas-data");

(async () => {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  const data = files.map((f) => [f.replace(/^\d+_/, "").replace(/\.json$/, ""), EJSON.deserialize(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")))]);
  if (dryRun) {
    data.forEach(([n, docs]) => console.log(n, docs.length));
    console.log("dry run ok, total", data.reduce((a, [, d]) => a + d.length, 0));
    return;
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const name = mongoose.connection.name;
  if (!name.endsWith("_test")) throw new Error(`Refusing: database "${name}" does not end with _test`);
  const db = mongoose.connection.db;
  for (const [col, docs] of data) {
    await db.collection(col).deleteMany({});
    await db.collection(col).insertMany(docs);
  }
  console.log("Reset done:", name);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
