const { loadEnv } = require("./config/env");
const connectDB = require("./config/db");
const { startJobs } = require("./jobs");

async function main() {
  const env = loadEnv();
  await connectDB(env.mongoUri);
  const app = require("./app");
  app.listen(env.port, () => console.log("API running on port " + env.port));
  if (env.nodeEnv !== "test") startJobs();
}

main().catch((e) => {
  console.error("Startup failed:", e.message);
  process.exit(1);
});
