// Contact messages for the Administrator (W26 to W28, S61, R25).
// Lifecycle: New -> Read -> Replied -> Closed. Never back. ipHash is never returned.
const { ContactMessage } = require("../models");
const ApiError = require("../utils/ApiError");
const sanitizeText = require("../utils/sanitizeText");
const { auditLog } = require("../utils/auditLog");

const RANK = { New: 0, Read: 1, Replied: 2, Closed: 3 };
const strip = (doc) => {
  if (!doc) return doc;
  const { ipHash, ...rest } = doc; // eslint-disable-line no-unused-vars
  return rest;
};

async function listMessages({ status, page, limit }) {
  const filter = status ? { status } : {};
  const total = await ContactMessage.countDocuments(filter);
  const rows = await ContactMessage.find(filter, { ipHash: 0 })
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  return { items: rows.map(strip), page, limit, total, pages: Math.ceil(total / limit) };
}

async function loadMessage(id) {
  const msg = await ContactMessage.findOne({ _id: id }).lean();
  if (!msg) throw ApiError.notFound("Message not found", "MESSAGE_NOT_FOUND");
  return msg;
}

// Opening a New message marks it Read and stores who and when (S61).
async function openMessage(actor, id) {
  const before = await loadMessage(id);
  if (before.status !== "New") return strip(before);

  // Atomic: only if it is still New (two admins opening at once).
  const after = await ContactMessage.findOneAndUpdate(
    { _id: id, status: "New" },
    { $set: { status: "Read", handledByUserId: actor.id, handledOn: new Date() } },
    { new: true }
  ).lean();
  if (!after) return strip(await loadMessage(id));

  await auditLog(actor.id, "website.message.read", "contactmessages", id, strip(before), strip(after));
  return strip(after);
}

async function updateMessage(actor, id, { status, internalNote }) {
  const before = await loadMessage(id);
  const set = {};

  if (status !== undefined && status !== before.status) {
    if (RANK[status] < RANK[before.status]) {
      throw ApiError.conflict(`A ${before.status} message cannot go back to ${status}`, "INVALID_TRANSITION");
    }
    set.status = status;
    set.handledByUserId = actor.id;
    set.handledOn = new Date();
  }
  if (internalNote !== undefined) set.internalNote = sanitizeText(internalNote, 1000) || null;

  if (!Object.keys(set).length) return strip(before);

  const after = await ContactMessage.findOneAndUpdate({ _id: id, status: before.status }, { $set: set }, { new: true }).lean();
  if (!after) throw ApiError.conflict("Message was changed by someone else, reload", "CONFLICT");

  await auditLog(actor.id, "website.message.update", "contactmessages", id, strip(before), strip(after));
  return strip(after);
}

module.exports = { listMessages, openMessage, updateMessage };
