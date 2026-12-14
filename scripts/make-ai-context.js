#!/usr/bin/env node
/**
 * Builds ONE markdown file with everything an AI assistant needs for ONE team member.
 *   npm run ai -- <member> [--min] [--frontend]
 * members: faizan | junaid | safwan | sameer | hafsa | noziya | ayesha
 * Output:  ai-context/<member>.md  (paste its content as the FIRST message of a new AI chat)
 * No dependencies. Works on Windows, Linux, macOS.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const CTX = path.join(ROOT, "AI_CONTEXT");
const MEMBERS = ["faizan", "junaid", "safwan", "sameer", "hafsa", "noziya", "ayesha"];

const args = process.argv.slice(2);
const member = (args.find((a) => !a.startsWith("--")) || "").toLowerCase();
const min = args.includes("--min");
const frontend = args.includes("--frontend");

if (!MEMBERS.includes(member)) {
  console.log("Usage: npm run ai -- <member> [--min] [--frontend]");
  console.log("members: " + MEMBERS.join(" | "));
  process.exit(1);
}

const read = (f) => fs.readFileSync(path.join(CTX, f), "utf8");
const moduleFile = read(path.join("modules", member + ".md"));
const name = member.charAt(0).toUpperCase() + member.slice(1);

function section(text, startMarker, endMarker) {
  const s = text.indexOf(startMarker);
  if (s === -1) return "";
  const e = endMarker ? text.indexOf(endMarker, s + startMarker.length) : -1;
  return text.slice(s, e === -1 ? undefined : e).trim();
}

function dbSubset() {
  const m = /^Collections:\s*(.+)$/m.exec(moduleFile);
  const wanted = m ? m[1].split(",").map((x) => x.trim()) : [];
  const db = read("01_DATABASE.md");
  const parts = db.split(/^### /m);
  const head = parts.shift().trim();
  const chosen = parts.filter((p) => wanted.includes(p.split("\n")[0].trim())).map((p) => "### " + p.trim());
  return head + "\n\n" + chosen.join("\n\n");
}

const header = `# CONTEXT FOR AI ASSISTANT (member: ${name})

You are helping ${name}, a student developer of the AISC OJT Portal (MERN + MongoDB Atlas).
Read everything below. Then reply ONLY with: "Context loaded" and a 5-line summary of the tasks of ${name}. Then wait for my first task.
After that: answer ONE task at a time, give complete code for every changed file (no "rest of the code"), obey the NEVER DO rules, and finish each answer with a 5-line self-check.
`;

let parts = [];
if (frontend) {
  // FRONTEND MODE: everything a member's AI needs for the UI. Also attach design-system/reference/homepage-mockup.jpg by hand.
  const readRoot = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const fe = read("05_FRONTEND.md").split("\n").filter((l, i) => i < 8 || !l.startsWith("|") || l.includes(name) || l.startsWith("| Role") || l.startsWith("|---")).join("\n");
  parts = [
    header.replace("Then wait for my first task.", "Then wait for my first task. This is FRONTEND mode: obey the design system exactly (light and dark theme, Tailwind semantic classes, fixed shell sizes)."),
    readRoot("design-system/COLOR_PALETTE.md"),
    readRoot("design-system/DESIGN_SYSTEM.md"),
    readRoot("docs/frontend/00_COMMON_READ_FIRST.md"),
    readRoot("docs/frontend/members/" + member + ".md"),
    section(read("02_RULES.md"), "## NEVER DO (short)", "<!--CUT-->"),
    fe,
  ];
} else if (min) {
  parts = [header, section(read("02_RULES.md"), "## NEVER DO (short)", "<!--CUT-->"), section(read("00_PROJECT_CORE.md"), "## Roles", "## Registration scenarios"), section(read("00_PROJECT_CORE.md"), "## Status values", "## Marks"), read("07_HELPERS.md"), moduleFile, dbSubset()];
} else {
  parts = [header, read("00_PROJECT_CORE.md"), read("02_RULES.md").replace("<!--CUT-->", ""), read("07_HELPERS.md"), moduleFile, dbSubset(), section(read("04_SCENARIOS_TESTS.md"), "## Test recipe", null)];
}

const out = parts.filter(Boolean).join("\n\n---\n\n") + "\n";
const dir = path.join(ROOT, "ai-context");
fs.mkdirSync(dir, { recursive: true });
// the generated folder ignores itself, so nobody commits it by accident
fs.writeFileSync(path.join(dir, ".gitignore"), "*\n!.gitignore\n");
const file = path.join(dir, member + (frontend ? "-frontend" : "") + ".md");
fs.writeFileSync(file, out);
console.log(`Written: ${path.relative(ROOT, file)}`);
console.log(`Size: ${out.length} characters (about ${Math.round(out.length / 4)} tokens).`);
if (out.length > 40000) console.log("Tip: too long for some free plans. Use --min (backend mode) or paste the files one by one.");
if (frontend) console.log("Also attach the image design-system/reference/homepage-mockup.jpg and the GitHub zip to the chat.");
