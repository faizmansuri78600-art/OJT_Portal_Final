// Generates the certificate PDF and saves it under uploads/certificates/.
// Uses the company's uploaded format when there is one, otherwise the college design.
const fs = require("fs");
const path = require("path");
const { renderOnTemplate } = require("./certificateTemplate");
const { renderDefault } = require("./defaultCertificate");

async function generateCertificatePdf(data) {
  if (!/^[A-Za-z0-9-]+$/.test(String(data.certificateId))) throw new Error("Invalid certificate id");
  fs.mkdirSync(path.join("uploads", "certificates"), { recursive: true });
  const relPath = `uploads/certificates/${data.certificateId}.pdf`;
  const useCompanyFormat = data.templatePath && fs.existsSync(data.templatePath);
  const bytes = useCompanyFormat ? await renderOnTemplate(data.templatePath, data.layout, data) : await renderDefault(data);
  fs.writeFileSync(relPath, bytes);
  return relPath;
}

module.exports = { generateCertificatePdf };
