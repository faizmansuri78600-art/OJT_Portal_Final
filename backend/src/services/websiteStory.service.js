const { SuccessStory, WEB, audit, mediaUrlMap, mediaExists, pageInfo, plain } = require("./websiteShared");
const ApiError = require("../utils/ApiError");
const nextId = require("../utils/nextId");

const ENTITY = "successstories";

function toAdminStory(doc, urls) {
  return {
    id: doc._id,
    studentName: doc.studentName,
    department: doc.department || null,
    batchYear: doc.batchYear || null,
    companyName: doc.companyName || null,
    quote: doc.quote,
    photoMediaId: doc.photoMediaId || null,
    photoUrl: doc.photoMediaId ? urls.get(doc.photoMediaId) || null : null,
    displayOrder: doc.displayOrder,
    consentConfirmed: Boolean(doc.consentConfirmed),
    status: doc.status,
    publishedOn: doc.publishedOn || null,
    createdByUserId: doc.createdByUserId || null,
  };
}

async function present(doc) {
  const urls = await mediaUrlMap([doc.photoMediaId]);
  return toAdminStory(doc, urls);
}

async function assertPhoto(photoMediaId) {
  if (photoMediaId && !(await mediaExists(photoMediaId))) {
    throw ApiError.badRequest("Photo not found in the media library", "MEDIA_NOT_FOUND");
  }
}

// W13
async function listStories({ status, page, limit }) {
  const filter = status ? { status } : {};
  const [total, rows] = await Promise.all([
    SuccessStory.countDocuments(filter),
    SuccessStory.find(filter).sort({ displayOrder: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
  ]);
  const urls = await mediaUrlMap(rows.map((r) => r.photoMediaId));
  return { items: rows.map((r) => toAdminStory(r, urls)), ...pageInfo(total, page, limit) };
}

// W14: always created as Draft. studentId-like ids never come from the client.
async function createStory(actorUserId, body) {
  await assertPhoto(body.photoMediaId);

  let displayOrder = body.displayOrder;
  if (displayOrder === undefined) {
    const last = await SuccessStory.findOne().sort({ displayOrder: -1 }).select("displayOrder").lean();
    displayOrder = last ? last.displayOrder + 1 : 1;
  }

  const created = await SuccessStory.create({
    _id: await nextId("successstories"),
    studentName: body.studentName,
    department: body.department,
    batchYear: body.batchYear,
    companyName: body.companyName,
    quote: body.quote,
    photoMediaId: body.photoMediaId || null,
    displayOrder,
    consentConfirmed: body.consentConfirmed === true,
    status: WEB.DRAFT,
    publishedOn: null,
    createdByUserId: actorUserId,
  });
  const doc = plain(created);
  await audit(actorUserId, "website.story.create", ENTITY, doc._id, null, doc);
  return present(doc);
}

// W15: edit. A Published story must keep its consent (R27), so consent cannot be removed while Published.
async function updateStory(actorUserId, id, changes) {
  await assertPhoto(changes.photoMediaId);

  const filter = { _id: id };
  if (changes.consentConfirmed === false) filter.status = { $ne: WEB.PUBLISHED };

  // Without { new: true } the update returns the document as it was before: an exact "before" snapshot.
  const before = await SuccessStory.findOneAndUpdate(filter, { $set: changes }, { runValidators: true }).lean();
  if (!before) {
    const exists = await SuccessStory.exists({ _id: id });
    if (!exists) throw ApiError.notFound("Success story not found", "STORY_NOT_FOUND");
    throw ApiError.badRequest("A published story needs student consent. Archive it first.", "CONSENT_REQUIRED");
  }
  const after = { ...before, ...changes };
  await audit(actorUserId, "website.story.update", ENTITY, id, before, after);
  return present(after);
}

// W16: publish | archive. Atomic: the expected current status is part of the update filter (R28).
async function changeStoryStatus(actorUserId, id, action) {
  if (action === "publish") {
    const publishedOn = new Date();
    const before = await SuccessStory.findOneAndUpdate(
      { _id: id, status: { $in: [WEB.DRAFT, WEB.ARCHIVED] }, consentConfirmed: true },
      { $set: { status: WEB.PUBLISHED, publishedOn } }
    ).lean();
    if (!before) {
      const current = await SuccessStory.findById(id).lean();
      if (!current) throw ApiError.notFound("Success story not found", "STORY_NOT_FOUND");
      if (current.status === WEB.PUBLISHED) throw ApiError.conflict("Story is already published", "ALREADY_PUBLISHED");
      throw ApiError.badRequest("Student consent required", "CONSENT_REQUIRED"); // S63
    }
    const after = { ...before, status: WEB.PUBLISHED, publishedOn };
    await audit(actorUserId, "website.story.publish", ENTITY, id, { status: before.status, publishedOn: before.publishedOn }, { status: WEB.PUBLISHED, publishedOn });
    return present(after);
  }

  const before = await SuccessStory.findOneAndUpdate(
    { _id: id, status: WEB.PUBLISHED },
    { $set: { status: WEB.ARCHIVED } }
  ).lean();
  if (!before) {
    const exists = await SuccessStory.exists({ _id: id });
    if (!exists) throw ApiError.notFound("Success story not found", "STORY_NOT_FOUND");
    throw ApiError.conflict("Only a published story can be archived", "INVALID_STATUS");
  }
  await audit(actorUserId, "website.story.archive", ENTITY, id, { status: WEB.PUBLISHED }, { status: WEB.ARCHIVED });
  return present({ ...before, status: WEB.ARCHIVED });
}

// W17: only a Draft can be deleted (R27, S64).
async function deleteStory(actorUserId, id) {
  const before = await SuccessStory.findOneAndDelete({ _id: id, status: WEB.DRAFT }).lean();
  if (!before) {
    const exists = await SuccessStory.exists({ _id: id });
    if (!exists) throw ApiError.notFound("Success story not found", "STORY_NOT_FOUND");
    throw ApiError.conflict("Only a Draft can be deleted. Archive a published story first.", "NOT_DRAFT");
  }
  await audit(actorUserId, "website.story.delete", ENTITY, id, before, null);
  return { id };
}

module.exports = { listStories, createStory, updateStory, changeStoryStatus, deleteStory };
