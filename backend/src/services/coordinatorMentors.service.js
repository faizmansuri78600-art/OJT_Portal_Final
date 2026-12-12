const mongoose = require("mongoose");
const ST = require("../constants/statuses");

const model = (name) => mongoose.model(name);
const DEFAULT_MENTOR_LIMIT = 10;

// Mentors (Faculty with an Active account) and their current active load.
// Active load = placements in status Assigned or Ongoing (R9).
async function listMentors() {
  const [settings, faculties, loads] = await Promise.all([
    model("Setting").findById("global").lean(),
    model("Faculty").find({}).sort({ _id: 1 }).lean(),
    model("AssignedOJT").aggregate([
      { $match: { status: { $in: ST.ACTIVE_OJT } } },
      { $group: { _id: "$facultyId", count: { $sum: 1 } } },
    ]),
  ]);
  const mentorLimit = (settings && settings.mentorLimit) || DEFAULT_MENTOR_LIMIT;

  const users = await model("User")
    .find({ _id: { $in: faculties.map((f) => f.userId) } })
    .select("email status")
    .lean();
  const userById = new Map(users.map((u) => [u._id, u]));
  const loadById = new Map(loads.map((l) => [l._id, l.count]));

  const items = faculties
    .filter((f) => {
      const u = userById.get(f.userId);
      return u && u.status === ST.USER.ACTIVE;
    })
    .map((f) => {
      const activeLoad = loadById.get(f._id) || 0;
      return {
        id: f._id,
        name: f.name,
        email: userById.get(f.userId).email,
        department: f.department,
        designation: f.designation,
        activeLoad,
        mentorLimit,
        availableSlots: Math.max(mentorLimit - activeLoad, 0),
        canAssign: activeLoad < mentorLimit,
      };
    });

  return { mentorLimit, items };
}

module.exports = { listMentors };
