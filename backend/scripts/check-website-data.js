// Verifies the website data after import (Blueprint v2.3 part 10.4b / Atlas update Part 5).
//   npm run db:check:website
const mongoose = require("mongoose");
require("dotenv").config();
const { todayIST } = require("../src/utils/dates");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const c = (name, filter = {}) => db.collection(name).countDocuments(filter);
  const today = todayIST();
  const names = await db.listCollections().toArray();

  let total = 0;
  for (const col of names) total += await c(col.name);

  const mediaIds = new Set((await db.collection("mediafiles").find().toArray()).map((m) => m._id));
  const used = [];
  (await db.collection("sitesettings").find().toArray()).forEach((s) => used.push(s.logoMediaId));
  (await db.collection("pagecontents").find().toArray()).forEach((p) =>
    ["published", "draft", "previous"].forEach((k) => p[k] && p[k].sections.forEach((s) => used.push(s.imageMediaId)))
  );
  (await db.collection("newsitems").find().toArray()).forEach((n) => used.push(n.coverMediaId));
  (await db.collection("successstories").find().toArray()).forEach((s) => used.push(s.photoMediaId));
  (await db.collection("partnercompanies").find().toArray()).forEach((p) => used.push(p.logoMediaId));
  const missingMedia = [...new Set(used.filter((id) => id && !mediaIds.has(id)))];

  const companyIds = new Set((await db.collection("companies").find().toArray()).map((x) => x._id));
  const unknownCompany = (await db.collection("partnercompanies").find({ companyId: { $ne: null } }).toArray())
    .filter((p) => !companyIds.has(p.companyId)).map((p) => p._id);

  const approved = (await db.collection("companies").find({ approvalStatus: "Approved" }).toArray()).map((x) => x._id);
  const partners = await db.collection("partnercompanies").find({ status: "Published" }).toArray();

  const rows = [
    ["collections (expected 28)", names.length],
    ["mediafiles / sitesettings / pagecontents / newsitems (6/1/3/6)",
      [await c("mediafiles"), await c("sitesettings"), await c("pagecontents"), await c("newsitems")].join(" / ")],
    ["faqs / successstories / partnercompanies / contactmessages (8/4/5/5)",
      [await c("faqs"), await c("successstories"), await c("partnercompanies"), await c("contactmessages")].join(" / ")],
    ["counters (expected 24)", await c("counters")],
    ["public news (3 until 2026-12-19, then 2)", await c("newsitems", { status: "Published", $or: [{ expiresOn: null }, { expiresOn: { $gte: today } }] })],
    ["public faqs / stories (6 / 2)", `${await c("faqs", { status: "Published" })} / ${await c("successstories", { status: "Published", consentConfirmed: true })}`],
    ["public partners (3)", partners.filter((p) => !p.companyId || approved.includes(p.companyId)).length],
    ["contact messages New (2)", await c("contactmessages", { status: "New" })],
    ["total documents (expected 336)", total],
    ["missing media ids (expected [])", JSON.stringify(missingMedia)],
    ["partners with unknown company (expected [])", JSON.stringify(unknownCompany)],
  ];
  rows.forEach(([k, v]) => console.log(String(k).padEnd(72), v));
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
