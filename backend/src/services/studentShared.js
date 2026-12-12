const mongoose = require("mongoose");
const { Company } = require("../models");
const ST = require("../constants/statuses");

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitSkills(text) {
  if (!text) return [];
  return String(text).split(",").map((s) => s.trim()).filter(Boolean);
}

async function approvedCompanyIds() {
  const rows = await Company.find({ approvalStatus: ST.COMPANY.APPROVED }).select("_id").lean();
  return rows.map((r) => r._id);
}

// R7 / Student browse rule: Open + approved company + before last date (the "seats left" rule is hasSeatsLeft).
function studentVisibleFilter(approvedIds, today) {
  return {
    status: ST.OPP.OPEN,
    companyId: { $in: approvedIds },
    lastDate: { $gte: today },
  };
}

const hasSeatsLeft = (opp) => opp.seatsFilled < opp.seats;

function toCompanyCard(company, full = false) {
  if (!company) return null;
  const card = { id: company._id, name: company.companyName, city: company.city || null };
  if (full) {
    card.state = company.state || null;
    card.website = company.website || null;
    card.description = company.description || null;
  }
  return card;
}

// Runs work(session) as ONE MongoDB transaction (Atlas supports it). If work throws, everything is rolled back.
// Inside the callback: pass { session } to writes, .session(session) to reads, and never run two operations in parallel.
async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

module.exports = {
  runInTransaction, escapeRegex, splitSkills, approvedCompanyIds, studentVisibleFilter, hasSeatsLeft, toCompanyCard };
