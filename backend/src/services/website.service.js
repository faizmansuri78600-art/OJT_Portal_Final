// Website: site settings and page content (Blueprint v2.3: R22, R25, R26, WM5, S51 to S53, S67).
// Every successful write writes an audit row and changes the page version by +1 (optimistic lock).
const { SiteSetting, PageContent, MediaFile } = require("../models");
const ApiError = require("../utils/ApiError");
const sanitizeText = require("../utils/sanitizeText");
const { auditLog } = require("../utils/auditLog");
const { PAGE_KEYS, WEB_SECTIONS, isValidSectionKey } = require("../constants/webSections");

const SITE_ID = "site";
const versionConflict = () => ApiError.conflict("Content changed, reload", "VERSION_CONFLICT");

async function assertMediaExists(ids) {
  const wanted = [...new Set(ids.filter(Boolean))];
  if (!wanted.length) return;
  const found = await MediaFile.find({ _id: { $in: wanted } }, { _id: 1 }).lean();
  const have = new Set(found.map((m) => m._id));
  const missing = wanted.filter((id) => !have.has(id));
  if (missing.length) throw ApiError.badRequest(`Image not found: ${missing.join(", ")}`, "MEDIA_NOT_FOUND");
}

// ---------- Site settings (W2, W3) ----------
async function getSite() {
  const site = await SiteSetting.findById(SITE_ID).lean();
  if (!site) throw ApiError.notFound("Site settings not found. Import the website data first", "SITE_NOT_FOUND");
  return site;
}

const SITE_TEXT_LIMITS = { collegeName: 150, tagline: 200, address: 300, phone: 30, email: 120, mapUrl: 300, footerText: 300 };

async function updateSite(actor, input) {
  const before = await getSite();
  const set = {};

  for (const [field, max] of Object.entries(SITE_TEXT_LIMITS)) {
    if (input[field] !== undefined) set[field] = sanitizeText(input[field], max);
  }
  if (set.collegeName === "") throw ApiError.badRequest("College name is required");

  if (input.logoMediaId !== undefined) {
    await assertMediaExists([input.logoMediaId]);
    set.logoMediaId = input.logoMediaId;
  }
  if (input.socialLinks) {
    for (const [k, v] of Object.entries(input.socialLinks)) set[`socialLinks.${k}`] = sanitizeText(v, 300);
  }

  set.updatedByUserId = actor.id;
  set.updatedAt = new Date();
  const after = await SiteSetting.findOneAndUpdate({ _id: SITE_ID }, { $set: set }, { new: true }).lean();
  await auditLog(actor.id, "website.site.update", "sitesettings", SITE_ID, before, after);
  return after;
}

// ---------- Page content (W4 to W7) ----------
async function listPages() {
  const pages = await PageContent.find({}).lean();
  return pages.sort((a, b) => PAGE_KEYS.indexOf(a.pageKey) - PAGE_KEYS.indexOf(b.pageKey));
}

async function loadPage(pageKey, version) {
  const page = await PageContent.findOne({ pageKey }).lean();
  if (!page) throw ApiError.notFound("Page not found", "PAGE_NOT_FOUND");
  if (page.version !== version) throw versionConflict();
  return page;
}

// Atomic: succeeds only if the version is still the one the admin saw (WM5, S67).
async function commit(actor, auditAction, before, set) {
  const after = await PageContent.findOneAndUpdate(
    { pageKey: before.pageKey, version: before.version },
    { $set: { ...set, version: before.version + 1 } },
    { new: true }
  ).lean();
  if (!after) throw versionConflict();
  await auditLog(actor.id, auditAction, "pagecontents", before._id, before, after);
  return after;
}

const pickSection = (s) => ({ key: s.key, title: s.title || "", body: s.body || "", imageMediaId: s.imageMediaId || null });

async function saveDraft(actor, pageKey, { version, sections }) {
  const seen = new Set();
  for (const s of sections) {
    if (!isValidSectionKey(pageKey, s.key)) throw ApiError.badRequest(`Unknown section "${s.key}" for page "${pageKey}"`);
    if (seen.has(s.key)) throw ApiError.badRequest(`Section "${s.key}" is sent twice`);
    seen.add(s.key);
  }

  const current = await loadPage(pageKey, version);
  await assertMediaExists(sections.map((s) => s.imageMediaId));

  const sent = new Map(
    sections.map((s) => [s.key, { key: s.key, title: sanitizeText(s.title, 150), body: sanitizeText(s.body, 10000), imageMediaId: s.imageMediaId || null }])
  );
  // Sections that were not sent keep their current text (draft first, else published), so a draft always has every section.
  const base = new Map(((current.draft || current.published).sections || []).map((s) => [s.key, pickSection(s)]));
  const merged = WEB_SECTIONS[pageKey].map((key) => sent.get(key) || base.get(key) || { key, title: "", body: "", imageMediaId: null });

  return commit(actor, "website.page.save-draft", current, {
    draft: { sections: merged, updatedOn: new Date(), updatedByUserId: actor.id },
  });
}

async function publishPage(actor, pageKey, version) {
  const current = await loadPage(pageKey, version);
  if (!current.draft) throw ApiError.badRequest("There is no draft to publish", "NO_DRAFT");

  return commit(actor, "website.page.publish", current, {
    previous: { sections: current.published.sections.map(pickSection), publishedOn: current.published.publishedOn },
    published: { sections: current.draft.sections.map(pickSection), publishedOn: new Date(), publishedByUserId: actor.id },
    draft: null,
  });
}

// Rollback swaps published and previous (R26). A second rollback swaps back: only one step is stored.
async function rollbackPage(actor, pageKey, version) {
  const current = await loadPage(pageKey, version);
  if (!current.previous) throw ApiError.conflict("There is no previous version to roll back to", "NO_PREVIOUS");

  return commit(actor, "website.page.rollback", current, {
    published: { sections: current.previous.sections.map(pickSection), publishedOn: current.previous.publishedOn, publishedByUserId: actor.id },
    previous: { sections: current.published.sections.map(pickSection), publishedOn: current.published.publishedOn },
  });
}

module.exports = { getSite, updateSite, listPages, saveDraft, publishPage, rollbackPage };
