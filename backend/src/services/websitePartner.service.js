const { PartnerCompany, WEB, audit, mediaUrlMap, mediaExists, pageInfo, plain } = require("./websiteShared");
const { Company } = require("../models");
const ST = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const nextId = require("../utils/nextId");

const ENTITY = "partnercompanies";

// S66: a partner linked to a company that is not Approved is hidden from the public site automatically.
const isVisibleOnPublicSite = (partner, company) =>
  partner.status === WEB.PUBLISHED && (!partner.companyId || (Boolean(company) && company.approvalStatus === ST.COMPANY.APPROVED));

function toAdminPartner(doc, urls, company) {
  return {
    id: doc._id,
    name: doc.name,
    logoMediaId: doc.logoMediaId || null,
    logoUrl: doc.logoMediaId ? urls.get(doc.logoMediaId) || null : null,
    website: doc.website,
    companyId: doc.companyId || null,
    company: doc.companyId && company ? { id: company._id, name: company.companyName } : null,
    companyApprovalStatus: doc.companyId ? (company ? company.approvalStatus : "Missing") : null,
    visibleOnPublicSite: isVisibleOnPublicSite(doc, company),
    displayOrder: doc.displayOrder,
    status: doc.status,
    publishedOn: doc.publishedOn || null,
    createdByUserId: doc.createdByUserId || null,
  };
}

async function present(doc) {
  const [urls, company] = await Promise.all([
    mediaUrlMap([doc.logoMediaId]),
    doc.companyId ? Company.findById(doc.companyId).select("companyName approvalStatus").lean() : null,
  ]);
  return toAdminPartner(doc, urls, company);
}

async function assertLogo(logoMediaId) {
  if (logoMediaId && !(await mediaExists(logoMediaId))) {
    throw ApiError.badRequest("Logo not found in the media library", "MEDIA_NOT_FOUND");
  }
}

async function assertCompany(companyId) {
  if (companyId && !(await Company.exists({ _id: companyId }))) {
    throw ApiError.badRequest("Company not found", "COMPANY_NOT_FOUND");
  }
}

// W18: all partners with the approval status of the linked company.
async function listPartners({ status, page, limit }) {
  const filter = status ? { status } : {};
  const [total, rows] = await Promise.all([
    PartnerCompany.countDocuments(filter),
    PartnerCompany.find(filter).sort({ displayOrder: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
  ]);
  const [urls, companies] = await Promise.all([
    mediaUrlMap(rows.map((r) => r.logoMediaId)),
    Company.find({ _id: { $in: rows.map((r) => r.companyId).filter(Boolean) } }).select("companyName approvalStatus").lean(),
  ]);
  const companyById = new Map(companies.map((c) => [c._id, c]));
  return { items: rows.map((r) => toAdminPartner(r, urls, companyById.get(r.companyId))), ...pageInfo(total, page, limit) };
}

// W19: always created as Draft.
async function createPartner(actorUserId, body) {
  await assertLogo(body.logoMediaId);
  await assertCompany(body.companyId);

  let displayOrder = body.displayOrder;
  if (displayOrder === undefined) {
    const last = await PartnerCompany.findOne().sort({ displayOrder: -1 }).select("displayOrder").lean();
    displayOrder = last ? last.displayOrder + 1 : 1;
  }

  const created = await PartnerCompany.create({
    _id: await nextId("partnercompanies"),
    name: body.name,
    logoMediaId: body.logoMediaId || null,
    website: body.website,
    companyId: body.companyId || null,
    displayOrder,
    status: WEB.DRAFT,
    publishedOn: null,
    createdByUserId: actorUserId,
  });
  const doc = plain(created);
  await audit(actorUserId, "website.partner.create", ENTITY, doc._id, null, doc);
  return present(doc);
}

// W20
async function updatePartner(actorUserId, id, changes) {
  await assertLogo(changes.logoMediaId);
  await assertCompany(changes.companyId);

  const before = await PartnerCompany.findOneAndUpdate({ _id: id }, { $set: changes }, { runValidators: true }).lean();
  if (!before) throw ApiError.notFound("Partner not found", "PARTNER_NOT_FOUND");
  const after = { ...before, ...changes };
  await audit(actorUserId, "website.partner.update", ENTITY, id, before, after);
  return present(after);
}

// W21: publish | archive, atomic with the expected current status (R28).
async function changePartnerStatus(actorUserId, id, action) {
  if (action === "publish") {
    const publishedOn = new Date();
    const before = await PartnerCompany.findOneAndUpdate(
      { _id: id, status: { $in: [WEB.DRAFT, WEB.ARCHIVED] } },
      { $set: { status: WEB.PUBLISHED, publishedOn } }
    ).lean();
    if (!before) {
      const current = await PartnerCompany.findById(id).select("status").lean();
      if (!current) throw ApiError.notFound("Partner not found", "PARTNER_NOT_FOUND");
      throw ApiError.conflict("Partner is already published", "ALREADY_PUBLISHED");
    }
    await audit(actorUserId, "website.partner.publish", ENTITY, id, { status: before.status, publishedOn: before.publishedOn }, { status: WEB.PUBLISHED, publishedOn });
    return present({ ...before, status: WEB.PUBLISHED, publishedOn });
  }

  const before = await PartnerCompany.findOneAndUpdate(
    { _id: id, status: WEB.PUBLISHED },
    { $set: { status: WEB.ARCHIVED } }
  ).lean();
  if (!before) {
    const exists = await PartnerCompany.exists({ _id: id });
    if (!exists) throw ApiError.notFound("Partner not found", "PARTNER_NOT_FOUND");
    throw ApiError.conflict("Only a published partner can be archived", "INVALID_STATUS");
  }
  await audit(actorUserId, "website.partner.archive", ENTITY, id, { status: WEB.PUBLISHED }, { status: WEB.ARCHIVED });
  return present({ ...before, status: WEB.ARCHIVED });
}

// W22: Draft only (R27).
async function deletePartner(actorUserId, id) {
  const before = await PartnerCompany.findOneAndDelete({ _id: id, status: WEB.DRAFT }).lean();
  if (!before) {
    const exists = await PartnerCompany.exists({ _id: id });
    if (!exists) throw ApiError.notFound("Partner not found", "PARTNER_NOT_FOUND");
    throw ApiError.conflict("Only a Draft can be deleted. Archive a published partner first.", "NOT_DRAFT");
  }
  await audit(actorUserId, "website.partner.delete", ENTITY, id, before, null);
  return { id };
}

module.exports = { listPartners, createPartner, updatePartner, changePartnerStatus, deletePartner };
