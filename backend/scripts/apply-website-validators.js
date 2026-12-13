// Applies $jsonSchema validators to the 8 website collections (Blueprint v2.3, Part J).
// Run AFTER the data is imported:  npm run db:validators:website
// Safe to run again: it only updates the validator of each collection.
const mongoose = require("mongoose");
require("dotenv").config();

const str = (extra = {}) => ({ bsonType: "string", ...extra });
const optStr = (extra = {}) => ({ bsonType: ["string", "null"], ...extra });
const DATE_ONLY = "^\\d{4}-\\d{2}-\\d{2}$";
const WEB = ["Draft", "Published", "Archived"];

const section = {
  bsonType: "object",
  required: ["key"],
  properties: { key: str(), title: str({ maxLength: 150 }), body: str({ maxLength: 10000 }), imageMediaId: optStr() },
};
const sections = { bsonType: "array", items: section };

const VALIDATORS = {
  sitesettings: { required: ["collegeName"], properties: { collegeName: str({ maxLength: 150 }) } },
  pagecontents: {
    required: ["pageKey", "published", "version"],
    properties: {
      pageKey: { enum: ["home", "about", "contact"] },
      version: { bsonType: "number", minimum: 1 },
      published: { bsonType: "object", required: ["sections"], properties: { sections } },
      draft: { bsonType: ["object", "null"] },
      previous: { bsonType: ["object", "null"] },
    },
  },
  newsitems: {
    required: ["title", "summary", "body", "category", "status"],
    properties: {
      title: str({ maxLength: 150 }), summary: str({ maxLength: 300 }), body: str({ maxLength: 10000 }),
      category: { enum: ["News", "Event", "Notice"] }, status: { enum: WEB },
      eventDate: optStr({ pattern: DATE_ONLY }), expiresOn: optStr({ pattern: DATE_ONLY }),
    },
  },
  faqs: {
    required: ["question", "answer", "category", "displayOrder", "status"],
    properties: {
      question: str({ maxLength: 200 }), answer: str({ maxLength: 2000 }),
      category: { enum: ["General", "Student", "Company"] }, displayOrder: { bsonType: "number" }, status: { enum: WEB },
    },
  },
  successstories: {
    required: ["studentName", "quote", "consentConfirmed", "status"],
    properties: {
      quote: str({ maxLength: 500 }), consentConfirmed: { bsonType: "bool" },
      displayOrder: { bsonType: "number" }, status: { enum: WEB },
    },
  },
  partnercompanies: {
    required: ["name", "status"],
    properties: { name: str({ maxLength: 150 }), status: { enum: WEB }, displayOrder: { bsonType: "number" } },
  },
  contactmessages: {
    required: ["name", "email", "subject", "message", "status", "createdAt"],
    properties: {
      name: str({ minLength: 2, maxLength: 80 }),
      email: str({ pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$" }),
      subject: str({ minLength: 3, maxLength: 120 }),
      message: str({ minLength: 10, maxLength: 2000 }),
      status: { enum: ["New", "Read", "Replied", "Closed"] },
      createdAt: { bsonType: "date" },
    },
  },
  mediafiles: {
    required: ["fileName", "mimeType", "sizeBytes"],
    properties: {
      mimeType: { enum: ["image/jpeg", "image/png", "image/webp"] },
      sizeBytes: { bsonType: "number", minimum: 1, maximum: 2097152 },
    },
  },
};

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const existing = new Set((await db.listCollections().toArray()).map((c) => c.name));
  for (const [name, schema] of Object.entries(VALIDATORS)) {
    const validator = { $jsonSchema: { bsonType: "object", ...schema } };
    if (existing.has(name)) {
      await db.command({ collMod: name, validator, validationLevel: "strict", validationAction: "error" });
    } else {
      await db.createCollection(name, { validator, validationLevel: "strict", validationAction: "error" });
    }
    console.log("validator ok", name);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });

