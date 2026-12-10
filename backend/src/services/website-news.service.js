const mongoose = require("mongoose");
const nextId = require("../utils/nextId");
const sanitizeText = require("../utils/sanitizeText");
const { auditLog } = require("../utils/auditLog");
const { fail, todayIST, changeStatus, deleteDraft } = require("./website-content.helper");

const model = (name) => mongoose.model(name);
const TEXT_LIMITS = { title: 150, summary: 300, body: 10000 };

const clean = (input) => {
  const out = { ...input };
  for (const [field, max] of Object.entries(TEXT_LIMITS)) {
    if (typeof out[field] === "string") out[field] = sanitizeText(out[field], max);
  }
  return out;
};

async function mediaMissing(mediaId) {
  if (!mediaId) return false;
  return !(await model("MediaFile").exists({ _id: mediaId }));
}

async function listNews(query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;

  const today = todayIST();
  const items = await model("NewsItem").find(filter).sort({ publishedOn: -1, _id: -1 }).lean();
  const data = items.map((n) => ({
    ...n,
    isExpired: n.status === "Published" && Boolean(n.expiresOn) && n.expiresOn < today,
  }));
  return { data };
}

async function createNews(actor, input) {
  const fields = clean(input);
  if (fields.expiresOn && fields.expiresOn < todayIST()) {
    return fail(400, "VALIDATION_ERROR", "Expiry date cannot be before today");
  }
  if (await mediaMissing(fields.coverMediaId)) {
    return fail(400, "VALIDATION_ERROR", "Cover image not found");
  }

  const _id = await nextId("newsitems");
  const doc = await model("NewsItem").create({
    _id,
    ...fields,
    eventDate: fields.eventDate || null,
    coverMediaId: fields.coverMediaId || null,
    expiresOn: fields.expiresOn || null,
    status: "Draft",
    publishedOn: null,
    createdByUserId: actor.userId,
    createdByRole: actor.role,
    updatedAt: new Date(),
  });

  const created = doc.toObject();
  await auditLog(actor.userId, "website.news.create", "newsitems", _id, null, created);
  return { data: created };
}

async function updateNews(actor, id, input) {
  const changes = clean(input);
  const before = await model("NewsItem").findById(id).lean();
  if (!before) return fail(404, "NOT_FOUND", "News item not found");

  const merged = { ...before, ...changes };
  if (merged.category === "Event" && !merged.eventDate) {
    return fail(400, "VALIDATION_ERROR", "Event date is required for an Event");
  }
  if (changes.expiresOn && changes.expiresOn < todayIST()) {
    return fail(400, "VALIDATION_ERROR", "Expiry date cannot be before today");
  }
  if (changes.coverMediaId && (await mediaMissing(changes.coverMediaId))) {
    return fail(400, "VALIDATION_ERROR", "Cover image not found");
  }

  const after = await model("NewsItem")
    .findByIdAndUpdate(id, { $set: { ...changes, updatedAt: new Date() } }, { new: true, runValidators: true })
    .lean();

  await auditLog(actor.userId, "website.news.update", "newsitems", id, before, after);
  return { data: after };
}

// Cannot publish an item whose expiry date has already passed.
const expiryCheck = (item, action) =>
  action === "publish" && item.expiresOn && item.expiresOn < todayIST()
    ? fail(400, "VALIDATION_ERROR", "Expiry date has passed. Edit the expiry date first")
    : null;

const setStatus = (actor, id, action) =>
  changeStatus({ modelName: "NewsItem", auditKey: "news", id, action, actor, check: expiryCheck });

const removeNews = (actor, id) => deleteDraft({ modelName: "NewsItem", auditKey: "news", id, actor });

module.exports = { listNews, createNews, updateNews, setStatus, removeNews };
