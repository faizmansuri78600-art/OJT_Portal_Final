// npm run check:ui  ->  finds the design-system mistakes that make modules look different from each other.
// Add `// check-ui-ignore` at the end of a line only when Faiz approved the exception.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = new URL("../src", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const SKIP_FILES = ["styles/tokens.css", "styles/app.css", "styles/global.css"];   // the only places with raw colour numbers (app.css/global.css = legacy website module)
const palette = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|sky|blue|indigo|violet|purple|fuchsia|pink|rose";

const RULES = [
  { id: "hex-colour", re: /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])/, msg: "hex colour: use a semantic class (bg-surface, text-heading ...)", only: /\.(jsx?|css)$/, skip: /styles\/index\.css$/ },
  { id: "rgb-colour", re: /\brgba?\(\s*\d/, msg: "rgb()/rgba() colour: use a semantic class", only: /\.jsx?$/ },
  { id: "default-palette", re: new RegExp(`\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|shadow|placeholder)-(?:${palette})-\\d{2,3}\\b`), msg: "default Tailwind colour does not exist in this project", only: /\.jsx?$/ },
  { id: "dark-prefix", re: /(^|[\s"'`])dark:[a-z]/, msg: "never use dark: (themes switch by CSS variables)", only: /\.jsx?$/ },
  { id: "inline-colour", re: /style=\{\{[^}]*\b(?:color|background|backgroundColor|borderColor|fill|stroke)\b/, msg: "inline colour style", only: /\.jsx?$/ },
  { id: "bg-white-card", re: /\bbg-white\b/, msg: "bg-white: use bg-surface (cards) or bg-input", only: /pages[\\/].*\.jsx$/ },
  { id: "emoji", re: /\p{Extended_Pictographic}/u, msg: "emoji: use a lucide-react icon", only: /\.jsx?$/ },
  { id: "raw-http", re: /\b(?:fetch|axios)\s*(?:\.\w+)?\s*\(|from\s+["']axios["']/, msg: "pages never call fetch/axios: use src/services/*", only: /pages[\\/].*\.jsx$/ },
  { id: "inner-html", re: /dangerouslySetInnerHTML/, msg: "dangerouslySetInnerHTML is banned: use <PlainTextView />", only: /\.jsx?$/ },
  { id: "console-log", re: /\bconsole\.log\s*\(/, msg: "console.log is banned", only: /\.jsx?$/ },
  { id: "other-icon-lib", re: /from\s+["'](?:react-icons|@heroicons|@mui\/icons|@fortawesome)/, msg: "icons only from lucide-react", only: /\.jsx?$/ },
];

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) { if (name !== "assets") walk(full); continue; }
    if (/\.(jsx?|css)$/.test(name)) files.push(full);
  }
})(ROOT);

let problems = 0;
for (const file of files) {
  const rel = relative(ROOT, file).split(sep).join("/");
  if (SKIP_FILES.includes(rel) || rel.startsWith("pages/design/")) continue;
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((raw, i) => {
    if (raw.includes("check-ui-ignore")) return;
    const line = raw.replace(/\/\*.*?\*\//g, "").replace(/(^|\s)\/\/.*$/, "");   // ignore comments
    for (const r of RULES) {
      if (r.only && !r.only.test(rel)) continue;
      if (r.skip && r.skip.test(rel)) continue;
      if (r.re.test(line)) { problems++; console.log(`${rel}:${i + 1}  [${r.id}] ${r.msg}\n    ${raw.trim().slice(0, 140)}`); }
    }
  });
}
if (problems) { console.log(`\ncheck:ui found ${problems} problem(s).`); process.exit(1); }
console.log(`check:ui OK (${files.length} files)`);
