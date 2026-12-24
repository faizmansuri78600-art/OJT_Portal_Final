const crypto = require("crypto");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const models = require("../models");
const { PROFILE_MODEL, ROLES } = require("../constants/roles");
const { USER, STUDENT, COMPANY } = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const nextId = require("../utils/nextId");
const generateToken = require("../utils/generateToken");
const { sendMail } = require("../utils/mailer");
const { loadEnv } = require("../config/env");

const { User, Student, Company, CompanyCoordinator } = models;
const BCRYPT_COST = 12;
const VERIFY_HOURS = 24;
const RESET_MINUTES = 30;
const GENERIC_LOGIN_ERROR = "Invalid email or password";

const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");
const newToken = () => crypto.randomBytes(32).toString("hex");
const hashPassword = (pw) => bcrypt.hash(pw, BCRYPT_COST);

// compared when the email is unknown, so a missing account takes as long as a wrong password
let dummyHash;
const getDummyHash = () => dummyHash || (dummyHash = bcrypt.hashSync("Dummy-password-1", BCRYPT_COST));

function removeFile(file) {
  if (file && file.path) fs.unlink(file.path, () => {});
}

async function loadProfile(user) {
  const Profile = models[PROFILE_MODEL[user.role]];
  return Profile ? Profile.findOne({ userId: user._id }).lean() : null;
}

async function mailVerification(user, name, token) {
  const link = `${loadEnv().clientUrl}/verify-email/${token}`;
  await sendMail({
    to: user.email,
    subject: "Verify your email - AISC OJT Portal",
    text: `Hello ${name},\n\nPlease verify your email within ${VERIFY_HOURS} hours:\n${link}\n\nIf you did not register, ignore this mail.`,
  });
}

async function register(body, file) {
  try {
    const email = body.email;
    if (await User.exists({ email })) throw ApiError.conflict("This email is already registered", "EMAIL_EXISTS");
    if (body.role === ROLES.STUDENT && (await Student.exists({ rollNumber: body.rollNumber }))) {
      throw ApiError.conflict("This roll number is already registered", "ROLL_EXISTS");
    }

    const passwordHash = await hashPassword(body.password);
    const token = newToken();
    const session = await mongoose.startSession();
    let userId;
    try {
      await session.withTransaction(async () => {
        userId = await nextId("users", session);
        await User.create(
          [{
            _id: userId, email, passwordHash, role: body.role, status: USER.PENDING_EMAIL, emailVerified: false,
            mustChangePassword: false, verifyTokenHash: sha256(token),
            verifyTokenExpiresAt: new Date(Date.now() + VERIFY_HOURS * 3600 * 1000),
          }],
          { session }
        );
        if (body.role === ROLES.STUDENT) {
          await Student.create(
            [{
              _id: await nextId("students", session), userId, rollNumber: body.rollNumber, name: body.name,
              department: body.department, isVerified: false, verificationStatus: STUDENT.PENDING,
              phone: body.phone, year: body.year, gender: body.gender, dateOfBirth: body.dateOfBirth, address: body.address,
            }],
            { session }
          );
        } else {
          const companyId = await nextId("companies", session);
          await Company.create(
            [{
              _id: companyId, companyName: body.companyName, street: body.street, city: body.city, state: body.state,
              zipCode: body.zipCode, website: body.website, description: body.description, isVerified: false,
              companyType: body.companyType, industry: body.industry, companySize: body.companySize,
              registrationNumber: body.registrationNumber,
              approvalStatus: COMPANY.PENDING, proofUrl: file ? file.path.replace(/\\/g, "/") : undefined,
            }],
            { session }
          );
          await CompanyCoordinator.create(
            [{ _id: await nextId("companycoordinators", session), userId, companyId, name: body.name, designation: body.designation, phone: body.phone }],
            { session }
          );
        }
      });
    } finally {
      await session.endSession();
    }

    await mailVerification({ email }, body.name, token);
    return { id: userId, email, role: body.role };
  } catch (e) {
    removeFile(file);
    if (e && e.code === 11000) throw ApiError.conflict("This email or roll number is already registered", "DUPLICATE");
    throw e;
  }
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).lean();
  const matches = await bcrypt.compare(password, user ? user.passwordHash : getDummyHash());
  if (!user || !matches) throw ApiError.unauthorized(GENERIC_LOGIN_ERROR, "INVALID_CREDENTIALS");

  if (user.status === USER.PENDING_EMAIL) throw ApiError.forbidden("Please verify your email first", "EMAIL_NOT_VERIFIED");
  if (user.status === USER.SUSPENDED) throw ApiError.forbidden("This account is suspended. Contact the administrator.", "ACCOUNT_SUSPENDED");

  const profile = await loadProfile(user);
  const env = loadEnv();
  return {
    token: generateToken(user, env.jwtSecret, env.jwtExpiresIn),
    user: {
      id: user._id, name: profile ? profile.name : null, email: user.email, role: user.role,
      mustChangePassword: Boolean(user.mustChangePassword),
    },
  };
}

async function verifyEmail(token) {
  const user = await User.findOneAndUpdate(
    { verifyTokenHash: sha256(token), verifyTokenExpiresAt: { $gt: new Date() }, status: USER.PENDING_EMAIL },
    { $set: { status: USER.ACTIVE, emailVerified: true }, $unset: { verifyTokenHash: "", verifyTokenExpiresAt: "" } }
  );
  if (!user) throw ApiError.badRequest("This verification link is invalid or has expired", "TOKEN_INVALID");
  return { verified: true };
}

// Always answers the same way, whether the account exists or not.
async function resendVerification({ email }) {
  const user = await User.findOne({ email, status: USER.PENDING_EMAIL }).lean();
  if (user) {
    const token = newToken();
    await User.updateOne(
      { _id: user._id },
      { $set: { verifyTokenHash: sha256(token), verifyTokenExpiresAt: new Date(Date.now() + VERIFY_HOURS * 3600 * 1000) } }
    );
    const profile = await loadProfile(user);
    await mailVerification(user, profile ? profile.name : "", token);
  }
  return null;
}

async function forgotPassword({ email }) {
  const user = await User.findOne({ email, status: USER.ACTIVE }).lean();
  if (user) {
    const token = newToken();
    await User.updateOne(
      { _id: user._id },
      { $set: { resetTokenHash: sha256(token), resetTokenExpiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000) } }
    );
    const link = `${loadEnv().clientUrl}/reset-password/${token}`;
    await sendMail({
      to: user.email,
      subject: "Reset your password - AISC OJT Portal",
      text: `Use this link within ${RESET_MINUTES} minutes to set a new password:\n${link}\n\nIf you did not ask for this, ignore this mail.`,
    });
  }
  return null;
}

async function resetPassword({ token, newPassword }) {
  const passwordHash = await hashPassword(newPassword);
  // one-time: the token fields are removed in the same atomic update that uses them
  const user = await User.findOneAndUpdate(
    { resetTokenHash: sha256(token), resetTokenExpiresAt: { $gt: new Date() }, status: USER.ACTIVE },
    { $set: { passwordHash, mustChangePassword: false }, $unset: { resetTokenHash: "", resetTokenExpiresAt: "" } }
  );
  if (!user) throw ApiError.badRequest("This reset link is invalid or has expired", "TOKEN_INVALID");
  return null;
}

async function me(ctx) {
  const user = await User.findById(ctx.user.id).lean();
  const p = ctx.profile || {};
  const profile = { id: p._id || null, name: p.name || null };
  if (user.role === ROLES.STUDENT) {
    Object.assign(profile, {
      rollNumber: p.rollNumber, department: p.department, isVerified: Boolean(p.isVerified), verificationStatus: p.verificationStatus,
    });
  } else if (user.role === ROLES.COMPANY) {
    const company = await Company.findById(p.companyId).lean();
    Object.assign(profile, {
      companyId: p.companyId, designation: p.designation || null,
      company: company ? { id: company._id, companyName: company.companyName, approvalStatus: company.approvalStatus } : null,
    });
  } else {
    Object.assign(profile, { department: p.department || null, designation: p.designation || null });
  }
  return {
    id: user._id, email: user.email, role: user.role, status: user.status,
    mustChangePassword: Boolean(user.mustChangePassword), profile,
  };
}

async function changePassword(userId, { oldPassword, newPassword }) {
  const user = await User.findById(userId).lean();
  if (!user || !(await bcrypt.compare(oldPassword, user.passwordHash))) {
    throw ApiError.badRequest("Current password is incorrect", "WRONG_PASSWORD");
  }
  if (oldPassword === newPassword) throw ApiError.badRequest("New password must be different", "SAME_PASSWORD");
  await User.updateOne({ _id: userId }, { $set: { passwordHash: await hashPassword(newPassword), mustChangePassword: false } });
  return null;
}

module.exports = {
  register, login, verifyEmail, resendVerification, forgotPassword, resetPassword, me, changePassword,
  hashPassword, newToken, sha256,
};
