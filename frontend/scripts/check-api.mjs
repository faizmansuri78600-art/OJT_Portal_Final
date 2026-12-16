// npm run check:api   ->   proves that the frontend can talk to the running backend, for every role.
// Needs Node 18+, the backend running (npm run dev:backend) and the TEST database (password Test@1234).
//   API_URL=http://localhost:5000/api npm run check:api
const API = (process.env.API_URL || "http://localhost:5000/api").replace(/\/$/, "");
const PASSWORD = process.env.TEST_PASSWORD || "Test@1234";

const ROLES = [
  { role: "Student", email: "ayesha.khan@aisc.edu", dashboard: "/students/me/dashboard", extra: ["/applications/mine", "/ojt/mine"] },
  { role: "CompanyCoordinator", email: "rao@infotech.com", dashboard: "/company/dashboard", extra: ["/companies/me", "/company/opportunities"] },
  { role: "Faculty", email: "sharma.faculty@aisc.edu", dashboard: "/mentor/dashboard", extra: ["/mentor/students"] },
  { role: "CollegeCoordinator", email: "khan.coordinator@aisc.edu", dashboard: "/coordinator/dashboard", extra: ["/coordinator/students", "/coordinator/companies"] },
  { role: "Administrator", email: "sheikh.admin@aisc.edu", dashboard: "/admin/dashboard", extra: ["/admin/users", "/admin/settings", "/admin/website/dashboard"] },
];
const PUBLIC = ["/health", "/public/site", "/public/pages/home", "/public/news", "/public/faqs"];

let failed = 0;
const line = (ok, text, note = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${text}${note ? "  -> " + note : ""}`); };

async function call(method, path, { token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* not json */ }
  return { status: res.status, json };
}
const envelopeOk = (r) => r.json && typeof r.json.success === "boolean" && "data" in r.json && "message" in r.json && "code" in r.json;

console.log(`API: ${API}\n`);
try { await call("GET", "/health"); } catch (e) {
  console.log(`Cannot reach ${API}. Start the backend (npm run dev:backend) and check the port.`);
  process.exit(1);
}

console.log("Public endpoints (no login)");
for (const p of PUBLIC) {
  const r = await call("GET", p);
  line(r.status === 200 && envelopeOk(r), `GET ${p}`, `HTTP ${r.status}${r.json?.code ? " " + r.json.code : ""}`);
}

console.log("\nAuth rules");
const bad = await call("POST", "/auth/login", { body: { email: "nobody@aisc.edu", password: "wrong-pass-1" } });
line(bad.status === 401 && bad.json?.code === "INVALID_CREDENTIALS", "Wrong login -> 401 INVALID_CREDENTIALS", `HTTP ${bad.status} ${bad.json?.code || ""}`);
const noTok = await call("GET", "/auth/me");
line(noTok.status === 401, "No token -> 401", `HTTP ${noTok.status}`);

for (const a of ROLES) {
  console.log(`\n${a.role}  (${a.email})`);
  const login = await call("POST", "/auth/login", { body: { email: a.email, password: PASSWORD } });
  const ok = login.status === 200 && login.json?.data?.token;
  line(ok, "POST /auth/login", `HTTP ${login.status} ${login.json?.message || ""}`);
  if (!ok) continue;
  const { token, user } = login.json.data;
  line(user.role === a.role, `login returns role ${a.role}`, `got ${user.role}`);
  line(typeof user.mustChangePassword === "boolean", "login returns mustChangePassword");
  const me = await call("GET", "/auth/me", { token });
  line(me.status === 200, "GET /auth/me", `HTTP ${me.status}`);
  for (const p of [a.dashboard, "/notifications", ...a.extra]) {
    const r = await call("GET", p, { token });
    const note = r.status === 501 ? "501 NOT_IMPLEMENTED: the page must show the ErrorState" : `HTTP ${r.status}${r.json?.message && r.status >= 400 ? " " + r.json.message : ""}`;
    line(r.status === 200 && envelopeOk(r), `GET ${p}`, note);
  }
  // role fence: a role must not read another role's dashboard
  const other = ROLES.find((x) => x.role !== a.role);
  const fence = await call("GET", other.dashboard, { token });
  line(fence.status === 403, `GET ${other.dashboard} is refused (403)`, `HTTP ${fence.status}`);
}

console.log(failed ? `\n${failed} check(s) FAILED.` : "\nAll checks passed. The frontend can talk to the backend.");
process.exit(failed ? 1 : 0);
