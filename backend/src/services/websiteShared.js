const mongoose = require("mongoose");
const models = require("../models");
const nextId = require("../utils/nextId");

// Website status lifecycle (Blueprint Part E). Same values Faizan puts in constants/statuses.js (WEB).
const WEB = { DRAFT: "Draft", PUBLISHED: "Published", ARCHIVED: "Archived" };

// Models of the website module are created by Faizan in models/index.js. If they are not merged yet,
// the same schema is registered here (exact collection names, string _id), so Step 4 works either way.
function modelOrDefine(name, collection, definition) {
  if (models[name]) return models[name];
  if (mongoose.models[name]) return mongoose.models[name];
  const schema = new mongoose.Schema({ _id: { type: String }, ...definition }, { collection, versionKey: false });
  return mongoose.model(name, schema);
}

const statusField = { type: String, enum: Object.values(WEB), default: WEB.DRAFT };

const SuccessStory = modelOrDefine("SuccessStory", "successstories", {
  studentName: { type: String, required: true },
  department: String,
  batchYear: String,
  companyName: String,
  quote: { type: String, required: true },
  photoMediaId: { type: String, default: null },
  displayOrder: { type: Number, default: 0 },
  consentConfirmed: { type: Boolean, default: false },
  status: statusField,
  publishedOn: { type: Date, default: null },
  createdByUserId: String,
});

const PartnerCompany = modelOrDefine("PartnerCompany", "partnercompanies", {
  name: { type: String, required: true },
  logoMediaId: { type: String, default: null },
  website: String,
  companyId: { type: String, default: null },
  displayOrder: { type: Number, default: 0 },
  status: statusField,
  publishedOn: { type: Date, default: null },
  createdByUserId: String,
});

const MediaFile = modelOrDefine("MediaFile", "mediafiles", {
  fileName: String,
  mimeType: String,
  sizeBytes: Number,
  altText: String,
  uploadedByUserId: String,
  createdAt: { type: Date, default: Date.now },
});

// R25: every data-changing website action writes one auditlogs row (actor, action, entity, before, after, at).
// If Faizan's shared auditLog helper is merged, replace the body of this function with a call to it.
async function audit(actorUserId, action, entity, entityId, before, after, reason = null) {
  const _id = await nextId("auditlogs");
  await models.AuditLog.create({ _id, actorUserId, action, entity, entityId, before: before ?? null, after: after ?? null, reason, at: new Date() });
}

// The database stores only the mediafiles _id. The public URL is built from the random file name (R23).
async function mediaUrlMap(ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map();
  const rows = await MediaFile.find({ _id: { $in: unique } }).select("fileName").lean();
  return new Map(rows.map((m) => [m._id, `/public-media/${m.fileName}`]));
}

async function mediaExists(id) {
  return Boolean(await MediaFile.exists({ _id: id }));
}

const pageInfo = (total, page, limit) => ({ total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });

const plain = (doc) => (doc && typeof doc.toObject === "function" ? doc.toObject() : doc);

module.exports = { WEB, SuccessStory, PartnerCompany, MediaFile, audit, mediaUrlMap, mediaExists, pageInfo, plain };
