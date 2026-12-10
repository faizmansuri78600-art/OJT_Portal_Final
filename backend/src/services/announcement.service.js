const mongoose = require("mongoose");
const nextId = require("../utils/nextId");
const { notify } = require("./notification.service");
const { todayIST } = require("../utils/dates");

const model = (name) => mongoose.model(name);

// users.role values (Blueprint 13.1)
const AUDIENCE_ROLES = {
  Students: ["Student"],
  Companies: ["CompanyCoordinator"],
  Mentors: ["Faculty"],
};
const ROLE_AUDIENCE = {
  Student: "Students",
  CompanyCoordinator: "Companies",
  Faculty: "Mentors",
};

const fail = (status, code, message) => ({ error: { status, code, message } });

async function listForRole(role) {
  const notExpired = [{ expiresOn: null }, { expiresOn: { $exists: false } }, { expiresOn: { $gte: todayIST() } }];
  const filter = { $or: notExpired };

  const audience = ROLE_AUDIENCE[role];
  if (audience) {
    // Students, companies and mentors see "All" plus their own audience.
    filter.audience = { $in: ["All", audience] };
  }
  // Coordinators and admins see every announcement.

  return model("Announcement").find(filter).sort({ publishedOn: -1, _id: -1 }).lean();
}

async function notifyAudience(announcement) {
  const roles =
    announcement.audience === "All" ? Object.values(AUDIENCE_ROLES).flat() : AUDIENCE_ROLES[announcement.audience];
  const users = await model("User").find({ role: { $in: roles }, status: "Active" }).select("_id").lean();
  for (const user of users) {
    await notify(user._id, {
      type: "Announcement",
      message: `New announcement: ${announcement.title}`,
      link: "/notifications",
    });
  }
}

async function createAnnouncement(actor, { title, message, audience, expiresOn }) {
  if (expiresOn && expiresOn < todayIST()) return fail(400, "VALIDATION_ERROR", "Expiry date cannot be before today");
  const _id = await nextId("announcements");
  const doc = await model("Announcement").create({
    _id,
    publishedByCoordinatorId: actor.role === "CollegeCoordinator" ? actor.profileId : null,
    title,
    message,
    audience,
    expiresOn: expiresOn || null,
    publishedOn: todayIST(),
  });
  await notifyAudience(doc);
  return { data: doc.toObject() };
}

async function updateAnnouncement(id, changes) {
  if (changes.expiresOn && changes.expiresOn < todayIST()) {
    return fail(400, "VALIDATION_ERROR", "Expiry date cannot be before today");
  }
  const updated = await model("Announcement")
    .findByIdAndUpdate(id, { $set: changes }, { new: true, runValidators: true })
    .lean();
  if (!updated) return fail(404, "NOT_FOUND", "Announcement not found");
  return { data: updated };
}

async function deleteAnnouncement(id) {
  const deleted = await model("Announcement").findByIdAndDelete(id).lean();
  if (!deleted) return fail(404, "NOT_FOUND", "Announcement not found");
  return { data: { _id: id } };
}

module.exports = { listForRole, createAnnouncement, updateAnnouncement, deleteAnnouncement };
