const crypto = require("crypto");
const mongoose = require("mongoose");
const models = require("../models");
const { ROLES, PROFILE_MODEL } = require("../constants/roles");
const { USER } = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const nextId = require("../utils/nextId");
const { auditLog } = require("../utils/auditLog");
const { sendMail } = require("../utils/mailer");
const { hashPassword } = require("./auth.service");
const { loadEnv } = require("../config/env");

const { User, Faculty, CollegeCoordinator, Administrator } = models;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 12 characters, always with an upper case letter, a lower case letter and a digit
function tempPassword() {
  const U = "ABCDEFGHJKLMNPQRSTUVWXYZ", L = "abcdefghijkmnpqrstuvwxyz", D = "23456789";
  const pick = (s) => s[crypto.randomInt(s.length)];
  const chars = [pick(U), pick(L), pick(D), ...Array.from({ length: 9 }, () => pick(U + L + D))];
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

const view = (u, name) => ({
  id: u._id, email: u.email, role: u.role, status: u.status, emailVerified: Boolean(u.emailVerified),
  mustChangePassword: Boolean(u.mustChangePassword), createdAt: u.createdAt, name: name || null,
});

async function namesFor(users) {
  const names = new Map();
  await Promise.all(
    Object.values(ROLES).map(async (role) => {
      const ids = users.filter((u) => u.role === role).map((u) => u._id);
      if (!ids.length) return;
      const profiles = await models[PROFILE_MODEL[role]].find({ userId: { $in: ids } }).select("userId name").lean();
      profiles.forEach((p) => names.set(p.userId, p.name));
    })
  );
  return names;
}

async function list({ role, status, q, page, limit }) {
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (q) filter.email = { $regex: escapeRegex(q), $options: "i" };
  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter).select("email role status emailVerified mustChangePassword createdAt")
      .sort({ createdAt: -1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
  ]);
  const names = await namesFor(users);
  return { items: users.map((u) => view(u, names.get(u._id))), page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
}

async function create(actor, body) {
  if (await User.exists({ email: body.email })) throw ApiError.conflict("This email is already registered", "EMAIL_EXISTS");
  const password = tempPassword();
  const passwordHash = await hashPassword(password);
  const session = await mongoose.startSession();
  let userId;
  try {
    await session.withTransaction(async () => {
      userId = await nextId("users", session);
      await User.create(
        [{ _id: userId, email: body.email, passwordHash, role: body.role, status: USER.ACTIVE, emailVerified: true, mustChangePassword: true }],
        { session }
      );
      if (body.role === ROLES.MENTOR) {
        await Faculty.create([{ _id: await nextId("faculties", session), userId, name: body.name, department: body.department, designation: body.designation }], { session });
      } else if (body.role === ROLES.COORDINATOR) {
        await CollegeCoordinator.create([{ _id: await nextId("collegecoordinators", session), userId, name: body.name, department: body.department }], { session });
      } else {
        await Administrator.create([{ _id: await nextId("administrators", session), userId, name: body.name }], { session });
      }
      await auditLog(actor, "CREATE_USER", "users", userId, null, { role: body.role, status: USER.ACTIVE }, "Account created by administrator", session);
    });
  } catch (e) {
    if (e && e.code === 11000) throw ApiError.conflict("This email is already registered", "EMAIL_EXISTS");
    throw e;
  } finally {
    await session.endSession();
  }

  await sendMail({
    to: body.email,
    subject: "Your AISC OJT Portal account",
    text: `Hello ${body.name},\n\nAn account was created for you (${body.role}).\nTemporary password: ${password}\nLog in at ${loadEnv().clientUrl}/login and change it when asked.`,
  });
  return view({ _id: userId, email: body.email, role: body.role, status: USER.ACTIVE, emailVerified: true, mustChangePassword: true, createdAt: new Date() }, body.name);
}

const ACTION_AUDIT = { suspend: "SUSPEND_USER", reactivate: "REACTIVATE_USER", delete: "DELETE_USER" };

// Suspend / reactivate / soft-delete. Soft-delete = the account is Suspended (data stays, login is blocked).
async function changeStatus(actor, id, { action, reason }) {
  const target = await User.findById(id).lean();
  if (!target) throw ApiError.notFound("User not found");
  if (target._id === actor.id) throw ApiError.conflict("You cannot suspend, delete or reactivate your own account", "SELF_ACTION");

  let nextStatus;
  if (action === "reactivate") {
    if (target.status !== USER.SUSPENDED) throw ApiError.conflict("Only a suspended account can be reactivated", "NOT_SUSPENDED");
    nextStatus = target.emailVerified ? USER.ACTIVE : USER.PENDING_EMAIL;
  } else {
    if (target.status === USER.SUSPENDED) throw ApiError.conflict("This account is already suspended", "ALREADY_SUSPENDED");
    if (target.role === ROLES.ADMIN && target.status === USER.ACTIVE) {
      const others = await User.countDocuments({ role: ROLES.ADMIN, status: USER.ACTIVE, _id: { $ne: id } });
      if (others === 0) throw ApiError.conflict("The last active administrator cannot be suspended or deleted", "LAST_ADMIN");
    }
    nextStatus = USER.SUSPENDED;
  }

  // the filter holds the status we read, so two admins cannot both win
  const updated = await User.findOneAndUpdate({ _id: id, status: target.status }, { $set: { status: nextStatus } }, { new: true }).lean();
  if (!updated) throw ApiError.conflict("The account was changed by someone else. Reload and try again.", "CHANGED");
  await auditLog(actor, ACTION_AUDIT[action], "users", id, { status: target.status }, { status: nextStatus }, reason || null);
  const names = await namesFor([updated]);
  return view(updated, names.get(updated._id));
}

async function resetPassword(actor, id) {
  const target = await User.findById(id).lean();
  if (!target) throw ApiError.notFound("User not found");
  if (target._id === actor.id) throw ApiError.conflict("Use change password for your own account", "SELF_ACTION");
  const password = tempPassword();
  await User.updateOne(
    { _id: id },
    { $set: { passwordHash: await hashPassword(password), mustChangePassword: true }, $unset: { resetTokenHash: "", resetTokenExpiresAt: "" } }
  );
  await auditLog(actor, "RESET_PASSWORD", "users", id, null, { mustChangePassword: true }, "Temporary password issued");
  await sendMail({
    to: target.email,
    subject: "Your temporary password - AISC OJT Portal",
    text: `A temporary password was set by the administrator.\nTemporary password: ${password}\nLog in at ${loadEnv().clientUrl}/login and change it when asked.`,
  });
  return { id, mustChangePassword: true };
}

module.exports = { list, create, changeStatus, resetPassword };
