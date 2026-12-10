const mongoose = require("mongoose");
const { auditLog } = require("../utils/auditLog");

const fail = (status, code, message) => ({ error: { status, code, message } });

// Today's date in India as YYYY-MM-DD
const todayIST = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

// publish: Draft or Archived -> Published. archive: Published -> Archived.
const TRANSITIONS = {
  publish: { from: ["Draft", "Archived"], set: () => ({ status: "Published", publishedOn: new Date() }), audit: "publish" },
  archive: { from: ["Published"], set: () => ({ status: "Archived" }), audit: "archive" },
};

async function changeStatus({ modelName, auditKey, id, action, actor, check }) {
  const Model = mongoose.model(modelName);
  const rule = TRANSITIONS[action];

  const before = await Model.findById(id).lean();
  if (!before) return fail(404, "NOT_FOUND", "Item not found");
  if (!rule.from.includes(before.status)) {
    return fail(409, "CONFLICT", `A ${before.status} item cannot be ${action === "publish" ? "published" : "archived"}`);
  }
  const problem = check && check(before, action);
  if (problem) return problem;

  // Atomic: only succeeds if the status is still the one we read (R28).
  const after = await Model.findOneAndUpdate(
    { _id: id, status: before.status },
    { $set: { ...rule.set(), updatedAt: new Date() } },
    { new: true }
  ).lean();
  if (!after) return fail(409, "CONFLICT", "Item was changed by someone else, reload");

  await auditLog(actor.userId, `website.${auditKey}.${rule.audit}`, modelName, id, before, after);
  return { data: after };
}

async function deleteDraft({ modelName, auditKey, id, actor }) {
  const Model = mongoose.model(modelName);
  const before = await Model.findById(id).lean();
  if (!before) return fail(404, "NOT_FOUND", "Item not found");
  if (before.status !== "Draft") {
    return fail(409, "CONFLICT", "Only a Draft can be deleted. Archive it first");
  }

  const removed = await Model.findOneAndDelete({ _id: id, status: "Draft" }).lean();
  if (!removed) return fail(409, "CONFLICT", "Item was changed by someone else, reload");

  await auditLog(actor.userId, `website.${auditKey}.delete`, modelName, id, before, null);
  return { data: { _id: id } };
}

module.exports = { fail, todayIST, changeStatus, deleteDraft };
