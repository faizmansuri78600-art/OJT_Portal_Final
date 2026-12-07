const Counter = require("../models/Counter");

// Atomic id generator. Usage: const id = await nextId("students", session);  -> "S1016"
// Never build ids from Date.now().
async function nextId(collectionName, session) {
  const c = await Counter.findOneAndUpdate(
    { _id: collectionName },
    { $inc: { seq: 1 } },
    { new: true, session }
  );
  if (!c) throw new Error("No counter for collection: " + collectionName);
  return `${c.prefix}${String(c.seq).padStart(c.pad, "0")}`;
}

module.exports = nextId;
