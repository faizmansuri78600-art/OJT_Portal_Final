const mongoose = require("mongoose");

const model = (name) => mongoose.model(name);

// "uploads/proofs/C001.pdf" -> "/files/proofs/C001.pdf" (served by the private files route with an ownership check).
function fileLink(path) {
  if (!path) return null;
  return "/files/" + String(path).replace(/^uploads\//, "");
}

// List companies for the College Coordinator. Optional filter: approvalStatus.
async function listCompanies({ approvalStatus, page = 1, limit = 20 } = {}) {
  const filter = {};
  if (approvalStatus) filter.approvalStatus = approvalStatus;

  const [total, companies] = await Promise.all([
    model("Company").countDocuments(filter),
    model("Company")
      .find(filter)
      .sort({ _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const contacts = await model("CompanyCoordinator")
    .find({ companyId: { $in: companies.map((c) => c._id) } })
    .sort({ _id: 1 })
    .lean();
  const users = await model("User")
    .find({ _id: { $in: contacts.map((c) => c.userId) } })
    .select("email status")
    .lean();
  const emailByUser = new Map(users.map((u) => [u._id, u.email]));

  const contactsByCompany = new Map();
  contacts.forEach((c) => {
    const list = contactsByCompany.get(c.companyId) || [];
    list.push({
      id: c._id,
      name: c.name,
      designation: c.designation,
      email: emailByUser.get(c.userId) || null,
    });
    contactsByCompany.set(c.companyId, list);
  });

  const items = companies.map((c) => ({
    id: c._id,
    companyName: c.companyName,
    city: c.city,
    state: c.state,
    website: c.website,
    description: c.description,
    approvalStatus: c.approvalStatus,
    isVerified: c.isVerified,
    rejectReason: c.rejectReason || null,
    approvedOn: c.approvedOn || null,
    verifiedByCoordinatorId: c.verifiedByCoordinatorId || null,
    proofLink: fileLink(c.proofUrl),
    logoLink: fileLink(c.logoUrl),
    contacts: contactsByCompany.get(c._id) || [],
  }));

  return { items, page, limit, total };
}

module.exports = { listCompanies, fileLink };
