const mongoose = require("mongoose");
const nextId = require("../utils/nextId");
const sanitizeText = require("../utils/sanitizeText");
const { auditLog } = require("../utils/auditLog");
const { fail, changeStatus, deleteDraft } = require("./website-content.helper");

const model = (name) => mongoose.model(name);
const TEXT_LIMITS = { question: 200, answer: 2000 };

const clean = (input) => {
  const out = { ...input };
  for (const [field, max] of Object.entries(TEXT_LIMITS)) {
    if (typeof out[field] === "string") out[field] = sanitizeText(out[field], max);
  }
  return out;
};

async function listFaqs(query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  const data = await model("Faq").find(filter).sort({ category: 1, displayOrder: 1, _id: 1 }).lean();
  return { data };
}

async function createFaq(actor, input) {
  const _id = await nextId("faqs");
  const doc = await model("Faq").create({
    _id,
    ...clean(input),
    status: "Draft",
    publishedOn: null,
    createdByUserId: actor.userId,
  });
  const created = doc.toObject();
  await auditLog(actor.userId, "website.faq.create", "faqs", _id, null, created);
  return { data: created };
}

async function updateFaq(actor, id, input) {
  const before = await model("Faq").findById(id).lean();
  if (!before) return fail(404, "NOT_FOUND", "FAQ not found");

  const after = await model("Faq")
    .findByIdAndUpdate(id, { $set: clean(input) }, { new: true, runValidators: true })
    .lean();
  await auditLog(actor.userId, "website.faq.update", "faqs", id, before, after);
  return { data: after };
}

const setStatus = (actor, id, action) => changeStatus({ modelName: "Faq", auditKey: "faq", id, action, actor });
const removeFaq = (actor, id) => deleteDraft({ modelName: "Faq", auditKey: "faq", id, actor });

module.exports = { listFaqs, createFaq, updateFaq, setStatus, removeFaq };
