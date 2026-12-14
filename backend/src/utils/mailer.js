// Send mail with nodemailer. Signature to keep: sendMail({ to, subject, text, html })
// With MAIL_HOST empty (development) the mail text is only printed, so links can be copied from the terminal.
const nodemailer = require("nodemailer");
const { loadEnv } = require("../config/env");
const logger = require("./logger");

let transporter;
function getTransporter(mail) {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: mail.host,
      port: mail.port,
      secure: mail.port === 465,
      auth: mail.user ? { user: mail.user, pass: mail.pass } : undefined,
    });
  }
  return transporter;
}

async function sendMail({ to, subject, text, html }) {
  const { mail, nodeEnv } = loadEnv();
  if (!mail.host) {
    logger.info(`MAIL (not sent, MAIL_HOST empty) to=${to} subject=${subject}`);
    if (nodeEnv !== "production") logger.info(text);
    return { queued: true, sent: false };
  }
  try {
    await getTransporter(mail).sendMail({ from: mail.from, to, subject, text, html });
    return { queued: true, sent: true };
  } catch (e) {
    // A mail problem must never break the request that triggered it.
    logger.error(`MAIL failed to=${to} subject=${subject}: ${e.message}`);
    return { queued: false, sent: false };
  }
}

module.exports = { sendMail };
