// Public contact form (P8). R24, W4, WM3: validation, honeypot, no automatic email, Administrators get an in-app notification.
const crypto = require("crypto");
const { ContactMessage, User } = require("../models");
const ApiError = require("../utils/ApiError");
const nextId = require("../utils/nextId");
const sanitizeText = require("../utils/sanitizeText");
const logger = require("../utils/logger");
const { notify } = require("./notification.service");
const { ROLES } = require("../constants/roles");
const { USER } = require("../constants/statuses");

// Only a hash of the IP is stored (never the IP itself).
const hashIp = (ip) => crypto.createHmac("sha256", process.env.JWT_SECRET || "aisc-ojt-ip-hash").update(String(ip || "")).digest("hex");

async function submitContact(input, ip) {
  // Honeypot: bots fill the hidden field. Answer like a success, store nothing (S59).
  if (input.website) return { stored: false };

  // Tags are stripped on the server (R22); the length rules must still hold after stripping.
  const clean = {
    name: sanitizeText(input.name, 80),
    email: String(input.email).trim().toLowerCase(),
    phone: input.phone ? String(input.phone).trim() : null,
    subject: sanitizeText(input.subject, 120),
    message: sanitizeText(input.message, 2000),
  };
  if (clean.name.length < 2 || clean.subject.length < 3 || clean.message.length < 10) {
    throw ApiError.badRequest("Name, subject and message must contain real text", "VALIDATION");
  }

  const _id = await nextId("contactmessages");
  await ContactMessage.create({
    _id, ...clean, status: "New", internalNote: null, handledByUserId: null, handledOn: null, createdAt: new Date(), ipHash: hashIp(ip),
  });

  // W4: in-app notification for every active Administrator. No email is sent. A failed notification must not lose the message.
  try {
    const admins = await User.find({ role: ROLES.ADMIN, status: USER.ACTIVE }).lean();
    await Promise.all(
      admins.map((a) => notify(a._id, { type: "ContactMessage", message: `New contact message: ${clean.subject}`, link: "/admin/website/messages" }))
    );
  } catch (err) {
    logger.error("contact notification failed", err.message);
  }
  return { stored: true };
}

module.exports = { submitContact };
