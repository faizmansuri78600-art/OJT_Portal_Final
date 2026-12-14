// Prints a JWT for a seeded test account so you can test endpoints in Postman before the login API (Junaid) is ready.
//   node scripts/make-test-token.js sana.iqbal@aisc.edu
// Works ONLY on a database whose name ends with _test. The token lives 12 hours.
require("dotenv").config();
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { User } = require("../src/models");

(async () => {
  const email = (process.argv[2] || "").toLowerCase();
  if (!email) throw new Error("Usage: node scripts/make-test-token.js <email>");
  await mongoose.connect(process.env.MONGODB_URI);
  if (!mongoose.connection.name.endsWith("_test")) throw new Error(`Refusing: database "${mongoose.connection.name}" does not end with _test`);
  const user = await User.findOne({ email }).lean();
  if (!user) throw new Error("No user with email " + email);
  console.log(jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "12h" }));
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
