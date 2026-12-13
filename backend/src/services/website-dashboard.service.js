// W1 Website dashboard: Published / Draft / Archived counts per type, unread messages, last 10 website changes.
const { PageContent, NewsItem, Faq, SuccessStory, PartnerCompany, MediaFile, ContactMessage, AuditLog } = require("../models");

const STATUSES = ["Draft", "Published", "Archived"];

async function countByStatus(Model) {
  const rows = await Model.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]);
  const out = { Draft: 0, Published: 0, Archived: 0 };
  rows.forEach((r) => { if (STATUSES.includes(r._id)) out[r._id] = r.n; });
  return out;
}

async function getDashboard() {
  const [pagesTotal, pagesWithDraft, news, faqs, stories, partners, media, unread, totalMessages, recent] = await Promise.all([
    PageContent.countDocuments({}),
    PageContent.countDocuments({ draft: { $ne: null } }),
    countByStatus(NewsItem),
    countByStatus(Faq),
    countByStatus(SuccessStory),
    countByStatus(PartnerCompany),
    MediaFile.countDocuments({}),
    ContactMessage.countDocuments({ status: "New" }),
    ContactMessage.countDocuments({}),
    AuditLog.find({ action: { $regex: "^website\\." } }).sort({ at: -1 }).limit(10).lean(),
  ]);

  return {
    pages: { total: pagesTotal, published: pagesTotal, draftPending: pagesWithDraft },
    news, faqs, stories, partners,
    media: { total: media },
    messages: { new: unread, total: totalMessages },
    recentChanges: recent,
  };
}

module.exports = { getDashboard };
