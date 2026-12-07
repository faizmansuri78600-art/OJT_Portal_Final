// OWNER: Junaid. Run every hour (setInterval or node-cron).
// Rule R6: applications with status "Selected" and offerExpiresOn < todayIST -> "Offer Declined",
// then notify company. Seat is not filled yet at Selected, so nothing to release.
async function runOfferExpiry() {
  // TODO(Junaid)
}

module.exports = { runOfferExpiry };
