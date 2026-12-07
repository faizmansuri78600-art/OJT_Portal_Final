const { Notification } = require("../models");
const nextId = require("../utils/nextId");

/**
 * Create an in-app notification. Call it INSIDE the service function that changes a status
 * (same transaction when you have a session). Pages never create notifications.
 *   await notify(userId, { type: "MentorAssigned", message: "Mentor assigned: Dr. Sharma.", link: "/student/my-ojt" }, session)
 * OWNER: Junaid (can extend). Everybody may call it from day 1.
 */
async function notify(userId, { type, message, link }, session) {
  const _id = await nextId("notifications", session);
  const [doc] = await Notification.create([{ _id, userId, type, message, link, isRead: false, sentOn: new Date() }], session ? { session } : {});
  return doc;
}

module.exports = { notify };
