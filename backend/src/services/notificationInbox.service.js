const { Notification } = require("../models");
const ApiError = require("../utils/ApiError");

const view = (n) => ({
  id: n._id, type: n.type || null, message: n.message, link: n.link || null, isRead: Boolean(n.isRead), sentOn: n.sentOn,
});

// Own notifications only, newest first.
async function list(userId, { page, limit, unread }) {
  const filter = { userId };
  if (unread) filter.isRead = false;
  const [total, items, unreadCount] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.find(filter).sort({ sentOn: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Notification.countDocuments({ userId, isRead: false }),
  ]);
  return { items: items.map(view), unreadCount, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
}

// Someone else's notification looks like a missing one (404), so ids cannot be probed.
async function markRead(userId, id) {
  const n = await Notification.findOneAndUpdate({ _id: id, userId }, { $set: { isRead: true } }, { new: true }).lean();
  if (!n) throw ApiError.notFound("Notification not found");
  return view(n);
}

async function markAllRead(userId) {
  const res = await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
  return { updated: res.modifiedCount };
}

module.exports = { list, markRead, markAllRead };
