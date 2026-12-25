require('dotenv').config();
const nodemailer = require('nodemailer');

const t = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

t.sendMail({
  from: process.env.MAIL_FROM,
  to: process.env.SMTP_USER,
  subject: 'SMTP test',
  text: 'Email kaam kar raha hai',
}).then(() => console.log('Mail sent')).catch(console.error);
