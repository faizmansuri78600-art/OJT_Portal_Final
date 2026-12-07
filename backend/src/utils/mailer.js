// OWNER: Junaid. Send mail with nodemailer. In development with empty MAIL_* just print the mail.
// Signature to keep: sendMail({ to, subject, text, html })
const logger = require("./logger");

async function sendMail({ to, subject, text }) {
  // TODO(Junaid): create transporter from env.mail and send. Until then:
  logger.info(`MAIL to=${to} subject=${subject}`);
  return { queued: true, text };
}

module.exports = { sendMail };
