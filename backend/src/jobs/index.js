const { runOfferExpiry } = require("./offerExpiry");
const { runAutoClose } = require("./autoCloseOpportunities");

function startJobs() {
  const HOUR = 60 * 60 * 1000;
  setInterval(() => runOfferExpiry().catch(console.error), HOUR);
  setInterval(() => runAutoClose().catch(console.error), HOUR);
}

module.exports = { startJobs };
