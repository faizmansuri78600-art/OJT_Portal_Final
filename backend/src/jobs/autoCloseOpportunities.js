// Runs every hour. Open opportunities with lastDate < todayIST, or seatsFilled >= seats, become "Closed".
const { OJTOpportunity } = require("../models");
const ST = require("../constants/statuses");
const { todayIST } = require("../utils/dates");

async function runAutoClose() {
  const res = await OJTOpportunity.updateMany(
    { status: ST.OPP.OPEN, $or: [{ lastDate: { $lt: todayIST() } }, { $expr: { $gte: ["$seatsFilled", "$seats"] } }] },
    { $set: { status: ST.OPP.CLOSED } }
  );
  return { closed: res.modifiedCount };
}

module.exports = { runAutoClose };
