const mongoose = require("mongoose");

const model = (name) => mongoose.model(name);

// List students for the College Coordinator. Optional filter: verificationStatus.
async function listStudents({ verificationStatus, page = 1, limit = 20 } = {}) {
  const filter = {};
  if (verificationStatus) filter.verificationStatus = verificationStatus;

  const [total, students] = await Promise.all([
    model("Student").countDocuments(filter),
    model("Student")
      .find(filter)
      .sort({ _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const users = await model("User")
    .find({ _id: { $in: students.map((s) => s.userId) } })
    .select("email status")
    .lean();
  const userById = new Map(users.map((u) => [u._id, u]));

  const items = students.map((s) => {
    const u = userById.get(s.userId);
    return {
      id: s._id,
      userId: s.userId,
      name: s.name,
      email: u ? u.email : null,
      accountStatus: u ? u.status : null,
      rollNumber: s.rollNumber,
      department: s.department,
      year: s.year,
      cgpa: s.cgpa,
      phone: s.phone,
      skills: s.skills || [],
      hasResume: Boolean(s.resumeUrl),
      verificationStatus: s.verificationStatus,
      isVerified: s.isVerified,
      rejectReason: s.rejectReason || null,
      verifiedByCoordinatorId: s.verifiedByCoordinatorId || null,
    };
  });

  return { items, page, limit, total };
}

module.exports = { listStudents };
