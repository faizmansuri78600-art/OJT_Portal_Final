// R25: every data-changing website action writes one auditlogs row.
// auditLog(actor, action, entity, entityId, before, after, reason)
// `actor` may be the user id string or an object { userId } / { id } / { _id }.
const mongoose = require("mongoose");
const nextId = require("./nextId");

const actorId = (actor) => (actor && typeof actor === "object" ? actor.userId || actor.id || actor._id : actor);

async function auditLog(actor, action, entity, entityId, before = null, after = null, reason = null, session) {
  const AuditLog = mongoose.model("AuditLog");
  const _id = await nextId("auditlogs", session);
  const doc = { _id, actorUserId: actorId(actor), action, entity, entityId, before, after, reason, at: new Date() };
  await AuditLog.create([doc], session ? { session } : undefined);
  return doc;
}

module.exports = { auditLog, actorId };
