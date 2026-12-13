// Website module models (Blueprint v2.3, Part J). String _id, exact collection names.
// Kept in its own file so models/index.js only needs one extra line.
const mongoose = require("mongoose");
const { Schema } = mongoose;
const ST = require("../constants/statuses");
const { PAGE_KEYS } = require("../constants/webSections");

const vals = (o) => Object.values(o);

function make(name, collection, def) {
  if (mongoose.models[name]) return mongoose.models[name];
  const schema = new Schema({ _id: { type: String }, ...def }, { collection, versionKey: false });
  return mongoose.model(name, schema);
}

const dateOnly = { type: String, default: null, match: /^\d{4}-\d{2}-\d{2}$/ };

const SectionSchema = new Schema(
  {
    key: { type: String, required: true },
    title: { type: String, default: "", maxlength: 150 },
    body: { type: String, default: "", maxlength: 10000 },
    imageMediaId: { type: String, default: null },
  },
  { _id: false }
);

const PublishedSchema = new Schema(
  { sections: [SectionSchema], publishedOn: Date, publishedByUserId: String },
  { _id: false }
);
const DraftSchema = new Schema({ sections: [SectionSchema], updatedOn: Date, updatedByUserId: String }, { _id: false });
const PreviousSchema = new Schema({ sections: [SectionSchema], publishedOn: Date }, { _id: false });

module.exports = {
  SiteSetting: make("SiteSetting", "sitesettings", {
    collegeName: { type: String, required: true, maxlength: 150 },
    tagline: { type: String, default: "" },
    logoMediaId: { type: String, default: null },
    address: String, phone: String, email: String, mapUrl: String,
    socialLinks: { facebook: String, instagram: String, linkedin: String, youtube: String },
    footerText: String, updatedByUserId: String, updatedAt: Date,
  }),
  PageContent: make("PageContent", "pagecontents", {
    pageKey: { type: String, enum: PAGE_KEYS, required: true, unique: true },
    published: { type: PublishedSchema, required: true },
    draft: { type: DraftSchema, default: null },
    previous: { type: PreviousSchema, default: null },
    version: { type: Number, min: 1, default: 1 },
  }),
  NewsItem: make("NewsItem", "newsitems", {
    title: { type: String, required: true, maxlength: 150 },
    summary: { type: String, required: true, maxlength: 300 },
    body: { type: String, required: true, maxlength: 10000 },
    category: { type: String, enum: vals(ST.NEWS_CATEGORY), required: true },
    eventDate: dateOnly, coverMediaId: { type: String, default: null },
    status: { type: String, enum: vals(ST.WEB), default: ST.WEB.DRAFT },
    publishedOn: { type: Date, default: null }, expiresOn: dateOnly,
    createdByUserId: String, createdByRole: String, updatedAt: Date,
  }),
  Faq: make("Faq", "faqs", {
    question: { type: String, required: true, maxlength: 200 },
    answer: { type: String, required: true, maxlength: 2000 },
    category: { type: String, enum: vals(ST.FAQ_CATEGORY), required: true },
    displayOrder: { type: Number, required: true },
    status: { type: String, enum: vals(ST.WEB), default: ST.WEB.DRAFT },
    publishedOn: { type: Date, default: null }, createdByUserId: String,
  }),
  SuccessStory: make("SuccessStory", "successstories", {
    studentName: { type: String, required: true }, department: String, batchYear: String, companyName: String,
    quote: { type: String, required: true, maxlength: 500 },
    photoMediaId: { type: String, default: null }, displayOrder: { type: Number, required: true },
    consentConfirmed: { type: Boolean, default: false },
    status: { type: String, enum: vals(ST.WEB), default: ST.WEB.DRAFT },
    publishedOn: { type: Date, default: null }, createdByUserId: String,
  }),
  PartnerCompany: make("PartnerCompany", "partnercompanies", {
    name: { type: String, required: true, maxlength: 150 },
    logoMediaId: { type: String, default: null }, website: String,
    companyId: { type: String, default: null }, displayOrder: { type: Number, required: true },
    status: { type: String, enum: vals(ST.WEB), default: ST.WEB.DRAFT },
    publishedOn: { type: Date, default: null }, createdByUserId: String,
  }),
  ContactMessage: make("ContactMessage", "contactmessages", {
    name: { type: String, required: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: null },
    subject: { type: String, required: true, minlength: 3, maxlength: 120 },
    message: { type: String, required: true, minlength: 10, maxlength: 2000 },
    status: { type: String, enum: vals(ST.MSG), default: ST.MSG.NEW },
    internalNote: { type: String, default: null }, handledByUserId: { type: String, default: null },
    handledOn: { type: Date, default: null }, createdAt: { type: Date, default: Date.now }, ipHash: String,
  }),
  MediaFile: make("MediaFile", "mediafiles", {
    fileName: { type: String, required: true, unique: true },
    mimeType: { type: String, enum: ["image/jpeg", "image/png", "image/webp"], required: true },
    sizeBytes: { type: Number, min: 1, max: 2097152, required: true },
    altText: { type: String, default: "" }, uploadedByUserId: String, createdAt: { type: Date, default: Date.now },
  }),
};
