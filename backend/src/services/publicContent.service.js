// Public website content (P1 to P7). R21, WM4: only Published content, and every response is built field by
// field (allow-list). A raw database document is never returned. Media ids become /public-media/<file> URLs.
const { SiteSetting, PageContent, NewsItem, Faq, SuccessStory, PartnerCompany, MediaFile, Company } = require("../models");
const ApiError = require("../utils/ApiError");
const { todayIST } = require("../utils/dates");
const { mediaUrl } = require("../config/publicMedia");

const PUBLISHED = "Published";

// { MF001: "/public-media/7f3a....png" } for the given ids. A missing media record simply gives no URL.
async function mediaUrlMap(ids) {
  const wanted = [...new Set(ids.filter(Boolean))];
  if (!wanted.length) return new Map();
  const files = await MediaFile.find({ _id: { $in: wanted } }).lean();
  return new Map(files.map((f) => [f._id, mediaUrl(f.fileName)]));
}
const urlOf = (map, id) => (id && map.get(id)) || null;

// News is visible while expiresOn is empty or today (IST) or later.
const liveNewsFilter = (extra = {}) => ({
  status: PUBLISHED,
  $or: [{ expiresOn: null }, { expiresOn: { $gte: todayIST() } }],
  ...extra,
});

// ---------- P1 ----------
async function getSite() {
  const s = await SiteSetting.findById("site").lean();
  if (!s) throw ApiError.notFound("Site settings not found", "SITE_NOT_FOUND");
  const map = await mediaUrlMap([s.logoMediaId]);
  const links = s.socialLinks || {};
  return {
    collegeName: s.collegeName,
    tagline: s.tagline || "",
    logoUrl: urlOf(map, s.logoMediaId),
    address: s.address || "",
    phone: s.phone || "",
    email: s.email || "",
    mapUrl: s.mapUrl || "",
    socialLinks: {
      facebook: links.facebook || "",
      instagram: links.instagram || "",
      linkedin: links.linkedin || "",
      youtube: links.youtube || "",
    },
    footerText: s.footerText || "",
  };
}

// ---------- P2 ----------
async function getPage(pageKey) {
  const page = await PageContent.findOne({ pageKey }).lean();
  if (!page || !page.published) throw ApiError.notFound("Page not found", "PAGE_NOT_FOUND");
  const sections = page.published.sections || [];
  const map = await mediaUrlMap(sections.map((s) => s.imageMediaId));
  return {
    pageKey: page.pageKey,
    sections: sections.map((s) => ({ key: s.key, title: s.title || "", body: s.body || "", imageUrl: urlOf(map, s.imageMediaId) })),
  };
}

// ---------- P3, P4 ----------
const newsCard = (n, map) => ({
  _id: n._id, title: n.title, summary: n.summary, category: n.category,
  eventDate: n.eventDate || null, coverUrl: urlOf(map, n.coverMediaId), publishedOn: n.publishedOn || null, expiresOn: n.expiresOn || null,
});

async function listNews({ category, page, limit }) {
  const filter = liveNewsFilter(category ? { category } : {});
  const total = await NewsItem.countDocuments(filter);
  const rows = await NewsItem.find(filter).sort({ publishedOn: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean();
  const map = await mediaUrlMap(rows.map((n) => n.coverMediaId));
  return { items: rows.map((n) => newsCard(n, map)), page, limit, total, pages: Math.ceil(total / limit) };
}

async function getNews(id) {
  const n = await NewsItem.findOne(liveNewsFilter({ _id: id })).lean();
  if (!n) throw ApiError.notFound("News item not found", "NEWS_NOT_FOUND"); // Draft, Archived, expired: all 404 (S62)
  const map = await mediaUrlMap([n.coverMediaId]);
  return { ...newsCard(n, map), body: n.body };
}

// ---------- P5 ----------
async function listFaqs({ category }) {
  const rows = await Faq.find({ status: PUBLISHED, ...(category ? { category } : {}) }).lean();
  rows.sort((a, b) => (a.category < b.category ? -1 : a.category > b.category ? 1 : a.displayOrder - b.displayOrder));
  return rows.map((f) => ({ _id: f._id, question: f.question, answer: f.answer, category: f.category, displayOrder: f.displayOrder }));
}

// ---------- P6 ----------
async function listStories() {
  const rows = await SuccessStory.find({ status: PUBLISHED }).sort({ displayOrder: 1, _id: 1 }).lean();
  const map = await mediaUrlMap(rows.map((s) => s.photoMediaId));
  // consentConfirmed is deliberately not returned.
  return rows.map((s) => ({
    _id: s._id, studentName: s.studentName, department: s.department, batchYear: s.batchYear,
    companyName: s.companyName, quote: s.quote, photoUrl: urlOf(map, s.photoMediaId), displayOrder: s.displayOrder,
  }));
}

// ---------- P7 ----------
async function listPartners() {
  const rows = await PartnerCompany.find({ status: PUBLISHED }).sort({ displayOrder: 1, _id: 1 }).lean();

  // S66: a partner linked to a company is shown only while that company is Approved.
  const companyIds = [...new Set(rows.map((p) => p.companyId).filter(Boolean))];
  const approved = new Set();
  if (companyIds.length) {
    const companies = await Company.find({ _id: { $in: companyIds }, approvalStatus: "Approved" }).lean();
    companies.forEach((c) => approved.add(c._id));
  }
  const visible = rows.filter((p) => !p.companyId || approved.has(p.companyId));

  const map = await mediaUrlMap(visible.map((p) => p.logoMediaId));
  return visible.map((p) => ({ _id: p._id, name: p.name, logoUrl: urlOf(map, p.logoMediaId), website: p.website || "", displayOrder: p.displayOrder }));
}

module.exports = { getSite, getPage, listNews, getNews, listFaqs, listStories, listPartners };
