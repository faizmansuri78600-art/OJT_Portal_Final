const fs = require("fs");
const path = require("path");
const { Student, User } = require("../models");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");

// Fields a student needs before applying (R3, S10, S11). Step 2 (apply) reuses this list.
const REQUIRED_FOR_APPLY = ["name", "department", "year", "cgpa", "phone", "skills", "resumeUrl"];

const RESUME_DIR = path.resolve("uploads", "resumes");

function isMissing(student, field) {
  const value = student[field];
  if (Array.isArray(value)) return value.length === 0;
  return value === undefined || value === null || value === "";
}

// resumeUrl in the database is a disk path ("uploads/resumes/x.pdf").
// The client gets the private download route instead (GET /files/:folder/:name).
function resumeApiPath(resumeUrl) {
  if (!resumeUrl) return null;
  const clean = String(resumeUrl).replace(/\\/g, "/");
  return `/files/${path.posix.basename(path.posix.dirname(clean))}/${path.posix.basename(clean)}`;
}

// Allow-list: only these fields ever leave the server.
function toProfile(student, email) {
  return {
    id: student._id,
    email: email || null,
    name: student.name,
    rollNumber: student.rollNumber,
    department: student.department,
    year: student.year,
    cgpa: student.cgpa,
    phone: student.phone,
    skills: student.skills || [],
    profilePhotoUrl: student.profilePhotoUrl || null,
    resumeUrl: resumeApiPath(student.resumeUrl),
    isVerified: Boolean(student.isVerified),
    verificationStatus: student.verificationStatus,
    rejectReason: student.verificationStatus === ST.STUDENT.REJECTED ? student.rejectReason || null : null,
    missingProfileFields: REQUIRED_FOR_APPLY.filter((f) => isMissing(student, f)),
  };
}

async function loadStudent(profileId) {
  if (!profileId) throw ApiError.notFound("Student profile not found", "STUDENT_NOT_FOUND");
  const student = await Student.findById(profileId).lean();
  if (!student) throw ApiError.notFound("Student profile not found", "STUDENT_NOT_FOUND");
  return student;
}

async function emailOf(userId) {
  const user = await User.findById(userId).select("email").lean();
  return user ? user.email : null;
}

async function getMyProfile(profileId) {
  const student = await loadStudent(profileId);
  return toProfile(student, await emailOf(student.userId));
}

async function updateMyProfile(profileId, changes) {
  const student = await loadStudent(profileId);

  // Default decision: department is locked once the Coordinator has verified the student.
  if (
    changes.department !== undefined &&
    student.verificationStatus === ST.STUDENT.VERIFIED &&
    changes.department !== student.department
  ) {
    throw ApiError.forbidden("Department cannot be changed after verification", "FIELD_LOCKED");
  }

  const updated = await Student.findByIdAndUpdate(
    profileId,
    { $set: changes },
    { new: true, runValidators: true }
  ).lean();

  return toProfile(updated, await emailOf(updated.userId));
}

function removeFile(filePath) {
  try {
    fs.unlinkSync(filePath);
  } catch (err) {
    // already gone: nothing to clean up
  }
}

function readHeader(filePath) {
  const fd = fs.openSync(filePath, "r");
  try {
    const buf = Buffer.alloc(4);
    fs.readSync(fd, buf, 0, 4, 0);
    return buf;
  } finally {
    fs.closeSync(fd);
  }
}

// R18: the type is checked from the file bytes, not only from the name.
function hasValidSignature(originalName, header) {
  const ext = path.extname(originalName || "").toLowerCase();
  const isPdf = header.toString("latin1") === "%PDF";
  const isZip = header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04;
  if (ext === ".pdf") return isPdf;
  if (ext === ".docx") return isZip;
  return false;
}

async function saveResume(profileId, file) {
  if (!file) throw ApiError.badRequest("Resume file is required (form field name: file)", "NO_FILE");

  let student;
  try {
    student = await loadStudent(profileId);
  } catch (err) {
    removeFile(file.path);
    throw err;
  }

  if (!hasValidSignature(file.originalname, readHeader(file.path))) {
    removeFile(file.path);
    throw ApiError.badRequest("Resume must be a real PDF or DOCX file", "INVALID_FILE_TYPE");
  }

  const newUrl = file.path.replace(/\\/g, "/");
  await Student.findByIdAndUpdate(profileId, { $set: { resumeUrl: newUrl } });

  // Delete the previous resume, but only if it really lives inside uploads/resumes.
  if (student.resumeUrl) {
    const oldPath = path.resolve(student.resumeUrl);
    if (oldPath.startsWith(RESUME_DIR + path.sep) && oldPath !== path.resolve(file.path)) removeFile(oldPath);
  }

  return { hasResume: true, resumeUrl: resumeApiPath(newUrl) };
}

module.exports = { REQUIRED_FOR_APPLY, getMyProfile, updateMyProfile, saveResume };
