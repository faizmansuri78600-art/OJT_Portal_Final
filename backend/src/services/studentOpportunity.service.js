const { OJTOpportunity, Application, Company } = require("../models");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");
const { ROLES } = require("../constants/roles");
const { todayIST } = require("../utils/dates");
const { escapeRegex, splitSkills, approvedCompanyIds, studentVisibleFilter, hasSeatsLeft, toCompanyCard } = require("./studentShared");
const { applyStatusFor } = require("./studentApplication.service");

const NO_MATCH = { $in: [] };

function toListItem(opp, company, myApplication) {
  return {
    id: opp._id,
    title: opp.title,
    company: toCompanyCard(company),
    skills: splitSkills(opp.skillsRequired),
    duration: opp.duration || null,
    mode: opp.mode || null,
    location: opp.location || null,
    isPaid: Boolean(opp.isPaid),
    status: opp.status,
    postedOn: opp.postedOn || null,
    lastDate: opp.lastDate || null,
    seats: opp.seats,
    seatsFilled: opp.seatsFilled,
    seatsLeft: Math.max(0, opp.seats - opp.seatsFilled),
    myApplication: myApplication ? { id: myApplication._id, status: myApplication.status } : null,
  };
}

// Role decides what the caller may see. Never trust a company id from the client (R16).
async function baseFilterFor(user, today) {
  if (user.role === ROLES.STUDENT) {
    const approved = await approvedCompanyIds();
    return { filter: studentVisibleFilter(approved, today), allowedCompanyIds: approved };
  }
  if (user.role === ROLES.COMPANY) {
    if (!user.companyId) throw ApiError.forbidden("No company linked to this account", "NO_COMPANY");
    return { filter: { companyId: user.companyId }, allowedCompanyIds: [user.companyId] };
  }
  return { filter: {}, allowedCompanyIds: null }; // Coordinator / Admin: everything
}

async function listOpportunities(user, query) {
  const today = todayIST();
  const { page, limit } = query;
  const { filter, allowedCompanyIds } = await baseFilterFor(user, today);

  // Only non-students may filter by status (students always get Open ones).
  if (query.status && user.role !== ROLES.STUDENT) filter.status = query.status;

  if (query.company) {
    const allowed = allowedCompanyIds === null || allowedCompanyIds.includes(query.company);
    filter.companyId = allowed ? query.company : NO_MATCH;
  }
  if (query.mode) filter.mode = query.mode;
  if (query.location) filter.location = new RegExp(escapeRegex(query.location), "i");
  if (query.duration) filter.duration = new RegExp(`^${escapeRegex(query.duration)}$`, "i");

  const and = [];
  if (query.keyword) {
    const rx = new RegExp(escapeRegex(query.keyword), "i");
    and.push({ $or: [{ title: rx }, { description: rx }, { skillsRequired: rx }] });
  }
  if (query.skills) {
    const wanted = query.skills.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 10);
    if (wanted.length) and.push({ $or: wanted.map((s) => ({ skillsRequired: new RegExp(escapeRegex(s), "i") })) });
  }
  if (and.length) filter.$and = and;

  const sort = { postedOn: -1, _id: -1 };
  let rows;
  let total;
  if (user.role === ROLES.STUDENT) {
    // "Seats left" compares two fields of the same document, so it is applied here after the database
    // filters (Open posts of approved companies are a small set), then the page is cut.
    const visible = (await OJTOpportunity.find(filter).sort(sort).lean()).filter(hasSeatsLeft);
    total = visible.length;
    rows = visible.slice((page - 1) * limit, page * limit);
  } else {
    [rows, total] = await Promise.all([
      OJTOpportunity.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      OJTOpportunity.countDocuments(filter),
    ]);
  }

  const companies = await Company.find({ _id: { $in: rows.map((o) => o.companyId) } }).select("companyName city").lean();
  const companyById = new Map(companies.map((c) => [c._id, c]));

  let appByOpp = new Map();
  if (user.role === ROLES.STUDENT && rows.length) {
    const mine = await Application.find({ studentId: user.profileId, opportunityId: { $in: rows.map((o) => o._id) } }).lean();
    appByOpp = new Map(mine.map((a) => [a.opportunityId, a]));
  }

  return {
    items: rows.map((o) => toListItem(o, companyById.get(o.companyId), appByOpp.get(o._id))),
    page,
    limit,
    total,
  };
}

function visibleToStudent(opp, company, today) {
  return (
    opp.status === ST.OPP.OPEN &&
    Boolean(company) &&
    company.approvalStatus === ST.COMPANY.APPROVED &&
    opp.lastDate >= today &&
    hasSeatsLeft(opp)
  );
}

async function getOpportunity(user, id) {
  const opp = await OJTOpportunity.findById(id).lean();
  if (!opp) throw ApiError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");

  const company = await Company.findById(opp.companyId).select("companyName city state website description approvalStatus").lean();

  if (user.role === ROLES.COMPANY) {
    // 404, not 403: another company must not learn that the id exists.
    if (!user.companyId || opp.companyId !== user.companyId) {
      throw ApiError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");
    }
  }

  let myApplication = null;
  if (user.role === ROLES.STUDENT) {
    myApplication = await Application.findOne({ studentId: user.profileId, opportunityId: id }).lean();
    // A student can open a post that is no longer open only if they applied to it (from My Applications). Drafts never.
    const allowed = visibleToStudent(opp, company, todayIST()) || (myApplication && opp.status !== ST.OPP.DRAFT);
    if (!allowed) throw ApiError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");
  }

  const data = {
    ...toListItem(opp, company, myApplication),
    description: opp.description || null,
    company: toCompanyCard(company, true),
  };
  if (user.role === ROLES.STUDENT) data.apply = await applyStatusFor(user.profileId, opp, company);
  return data;
}

module.exports = { listOpportunities, getOpportunity };
