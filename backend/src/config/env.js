require("dotenv").config();

const required = ["MONGODB_URI", "JWT_SECRET"];

function loadEnv() {
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) throw new Error("Missing in .env: " + missing.join(", "));
  if (process.env.NODE_ENV === "production" && process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET is too short for production");
  }
  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv: process.env.NODE_ENV || "development",
    mongoUri: process.env.MONGODB_URI,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
    clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
    mail: {
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT) || 587,
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
      from: process.env.MAIL_FROM || "AISC OJT Portal <no-reply@aisc.edu>",
    },
  };
}

module.exports = { loadEnv };
