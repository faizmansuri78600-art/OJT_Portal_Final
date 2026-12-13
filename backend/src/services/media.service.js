// Website media library (W23 to W25). R23, WM2: images go only to public-media/, type checked from the file bytes,
// random file name, recorded in mediafiles. A file used by Published content cannot be deleted (R27).
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { MediaFile, SiteSetting, PageContent, NewsItem, SuccessStory, PartnerCompany } = require("../models");
const ApiError = require("../utils/ApiError");
const nextId = require("../utils/nextId");
const sanitizeText = require("../utils/sanitizeText");
const { auditLog } = require("../utils/auditLog");
const { detectImageType } = require("../utils/imageType");
const { PUBLIC_MEDIA_DIR, ensurePublicMediaDir, mediaUrl } = require("../config/publicMedia");
const { MAX_BYTES } = require("../config/multerPublic");

const view = (m, usage) => ({
  _id: m._id, fileName: m.fileName, url: mediaUrl(m.fileName), mimeType: m.mimeType, sizeBytes: m.sizeBytes,
  altText: m.altText || "", uploadedByUserId: m.uploadedByUserId, createdAt: m.createdAt, ...(usage ? { usage } : {}),
});

async function uploadMedia(actor, file, { altText }) {
  if (!file) throw ApiError.badRequest("Choose an image file", "FILE_REQUIRED");
  if (file.size > MAX_BYTES) throw ApiError.badRequest("Image is larger than 2 MB", "FILE_TOO_LARGE");

  const type = detectImageType(file.buffer);
  if (!type) throw ApiError.badRequest("This file is not a valid JPG, PNG or WebP image", "FILE_TYPE");

  ensurePublicMediaDir();
  const fileName = crypto.randomBytes(8).toString("hex") + type.ext;
  const target = path.join(PUBLIC_MEDIA_DIR, fileName);
  await fs.writeFile(target, file.buffer, { flag: "wx" });

  try {
    const _id = await nextId("mediafiles");
    const doc = await MediaFile.create({
      _id, fileName, mimeType: type.mime, sizeBytes: file.size, altText: sanitizeText(altText, 200),
      uploadedByUserId: actor.id, createdAt: new Date(),
    });
    const created = doc.toObject ? doc.toObject() : doc;
    await auditLog(actor.id, "website.media.upload", "mediafiles", _id, null, created);
    return view(created);
  } catch (err) {
    await fs.unlink(target).catch(() => {}); // never leave a file without a database record
    throw err;
  }
}

// Where each media id is used. `live` counts uses that make deleting unsafe.
async function usageMap() {
  const usage = new Map();
  const hit = (id, where, live) => {
    if (!id) return;
    const u = usage.get(id) || { site: 0, pages: 0, news: 0, stories: 0, partners: 0, total: 0, live: 0 };
    u[where] += 1; u.total += 1; if (live) u.live += 1;
    usage.set(id, u);
  };

  const [site, pages, news, stories, partners] = await Promise.all([
    SiteSetting.findById("site").lean(),
    PageContent.find({}).lean(),
    NewsItem.find({}).lean(),
    SuccessStory.find({}).lean(),
    PartnerCompany.find({}).lean(),
  ]);

  if (site) hit(site.logoMediaId, "site", true);
  pages.forEach((p) => {
    // published sections are live; draft and previous would break on publish / rollback, so they count too
    ((p.published && p.published.sections) || []).forEach((s) => hit(s.imageMediaId, "pages", true));
    ((p.draft && p.draft.sections) || []).forEach((s) => hit(s.imageMediaId, "pages", true));
    ((p.previous && p.previous.sections) || []).forEach((s) => hit(s.imageMediaId, "pages", true));
  });
  news.forEach((n) => hit(n.coverMediaId, "news", n.status === "Published"));
  stories.forEach((s) => hit(s.photoMediaId, "stories", s.status === "Published"));
  partners.forEach((p) => hit(p.logoMediaId, "partners", p.status === "Published"));
  return usage;
}

async function listMedia() {
  const [files, usage] = await Promise.all([MediaFile.find({}).sort({ createdAt: -1, _id: -1 }).lean(), usageMap()]);
  return files.map((m) => view(m, usage.get(m._id) || { site: 0, pages: 0, news: 0, stories: 0, partners: 0, total: 0, live: 0 }));
}

async function deleteMedia(actor, id) {
  const before = await MediaFile.findById(id).lean();
  if (!before) throw ApiError.notFound("Image not found", "MEDIA_NOT_FOUND");

  const u = (await usageMap()).get(id);
  if (u && u.live > 0) throw ApiError.conflict("This image is used by live website content. Remove it there first", "MEDIA_IN_USE");

  await MediaFile.findOneAndDelete({ _id: id }).lean();
  await fs.unlink(path.join(PUBLIC_MEDIA_DIR, before.fileName)).catch((e) => { if (e.code !== "ENOENT") throw e; });
  await auditLog(actor.id, "website.media.delete", "mediafiles", id, before, null);
  return { _id: id };
}

module.exports = { uploadMedia, listMedia, deleteMedia };
