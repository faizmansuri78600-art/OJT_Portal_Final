// Test helpers. Tests run ONLY on a database whose name ends with "_test" (they change and restore data).
require("dotenv").config();
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { User, Counter } = require("../../src/models");

// describe.skip when no database is configured (for example in a CI without MongoDB)
const suite = process.env.MONGODB_URI ? describe : describe.skip;

async function connect() {
  await mongoose.connect(process.env.MONGODB_URI);
  if (!mongoose.connection.name.endsWith("_test")) {
    await mongoose.disconnect();
    throw new Error(`Tests run only on a database ending with _test (current: ${mongoose.connection.name})`);
  }
}
const disconnect = () => mongoose.disconnect();

// Bearer token for a seeded account (the login endpoint belongs to Junaid, so tests sign the token themselves)
async function tokenFor(email) {
  const u = await User.findOne({ email }).lean();
  if (!u) throw new Error("Test user not found: " + email);
  return jwt.sign({ userId: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: "1h" });
}
const bearer = (t) => ({ Authorization: `Bearer ${t}` });

// ids come from the counters collection: restore it so a test run leaves the database exactly as it was
const snapshotCounters = () => Counter.find({}).lean();
async function restoreCounters(snapshot) {
  for (const c of snapshot) await Counter.replaceOne({ _id: c._id }, c);
}

module.exports = { suite, connect, disconnect, tokenFor, bearer, snapshotCounters, restoreCounters };
