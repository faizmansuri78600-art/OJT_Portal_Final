const mongoose = require("mongoose");

async function connectDB(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  // Never print the URI (it contains the password).
  console.log("MongoDB connected: " + mongoose.connection.name);
}

module.exports = connectDB;
