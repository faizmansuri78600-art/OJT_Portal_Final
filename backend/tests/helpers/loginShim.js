// Temporary stand-in for POST /api/auth/login (Junaid's endpoint is not merged yet).
// Connects to the *_test database once and signs a token for a seeded account.
// When /auth/login works, the company tests can go back to calling it.
const { connect, tokenFor } = require("./testAuth");

let ready;
const login = async (email) => {
  if (!ready) ready = connect();
  await ready;
  return tokenFor(email);
};

module.exports = { login };
