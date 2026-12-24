// DEMO ONLY: creates a sample PDF for every resume / proof that is in the database but missing on disk.
// Run from the backend folder:  node scripts/make-sample-files.js
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const PDFDocument = require("pdfkit");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  for (const [collection, field] of [["students", "resumeUrl"], ["companies", "proofUrl"]]) {
    const rows = await mongoose.connection.collection(collection).find({ [field]: /\.pdf$/i }).toArray();
    for (const row of rows) {
      const file = path.resolve(row[field].replace(/\\/g, "/"));
      if (!file.startsWith(path.resolve("uploads") + path.sep) || fs.existsSync(file)) continue;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const doc = new PDFDocument();
      const out = fs.createWriteStream(file);
      doc.pipe(out);
      doc.fontSize(20).text(`SAMPLE FILE - ${row.name || row.companyName}`);
      doc.end();
      await new Promise((done) => out.on("finish", done));
      console.log("created", row[field]);
    }
  }
  await mongoose.disconnect();
})();
