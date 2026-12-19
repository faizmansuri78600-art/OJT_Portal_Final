// Runs every test file one by one. Before each file the _test database is reset,
// so tests that change data cannot break the next file (order dependency).
// Usage (inside backend/):  node scripts/run-all-tests.js [--skip=namePart,namePart]
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..");
const skipArg = process.argv.find((a) => a.startsWith("--skip="));
const skip = skipArg ? skipArg.slice(7).split(",").filter(Boolean) : [];
const files = fs.readdirSync(path.join(root, "tests")).filter((f) => f.endsWith(".test.js")).sort();
const run = (cmd) => spawnSync(cmd, { cwd: root, shell: true, stdio: "pipe", encoding: "utf8" });

const results = [];
for (const f of files) {
  if (skip.some((s) => f.includes(s))) {
    results.push([f, "SKIPPED", ""]);
    continue;
  }
  process.stdout.write(`${f} ... `);
  const reset = run("node scripts/reset-test-db.js");
  if (reset.status !== 0) {
    console.log("RESET FAILED");
    console.log((reset.stdout + reset.stderr).trim().split("\n").slice(-5).join("\n"));
    process.exit(1);
  }
  const r = run(`npx jest --runInBand --testTimeout=60000 --forceExit tests/${f}`);
  const out = r.stdout + r.stderr;
  const line = (out.match(/^Tests:.*$/m) || [""])[0];
  const ok = r.status === 0;
  console.log(ok ? "PASS" : "FAIL", line);
  if (!ok) fs.writeFileSync(path.join(root, `test-fail-${f}.log`), out);
  results.push([f, ok ? "PASS" : "FAIL", line]);
}
console.log("\n===== SUMMARY =====");
for (const [f, s, l] of results) console.log(s.padEnd(8), f.padEnd(36), l);
const failed = results.filter((r) => r[1] === "FAIL").length;
console.log(`\n${failed} failed. Details of failures: backend/test-fail-<file>.log`);
process.exit(failed ? 1 : 0);
