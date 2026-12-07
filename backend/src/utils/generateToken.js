const jwt = require("jsonwebtoken");

// Token carries only userId and role. Profile ids are loaded from the database on every request.
function generateToken(user, secret, expiresIn) {
  return jwt.sign({ userId: user._id, role: user.role }, secret, { expiresIn });
}

module.exports = generateToken;
