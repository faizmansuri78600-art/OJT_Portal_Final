import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Award, BarChart3, Briefcase, Building2, ClipboardCheck, Eye, EyeOff, GraduationCap, Home, Lock, LogIn, Mail } from "lucide-react";
import useAuth from "../../hooks/useAuth.js";
import { ROLE_PREFIX } from "../../constants/roles.js";
import { getErrorMessage, getErrorCode } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";
import { Button } from "../../components/common";
import Notice from "../../components/common/Notice.jsx";
import { LogoMark } from "../../components/layout/Logo.jsx";
import campus from "../../assets/login-campus.jpg";

// OWNER: Junaid
// Route: /login (full screen, OUTSIDE AuthLayout)   POST /auth/login via useAuth().signIn.
// Backend codes: INVALID_CREDENTIALS (401), EMAIL_NOT_VERIFIED (403), ACCOUNT_SUSPENDED (403).
// "Remember me" keeps only the EMAIL on this device (never the password or the token).
// Fixed brand text of this screen (no extra constants file needed)
const PORTAL_NAME = "AISC OJT Portal";
const COLLEGE_NAME = "Abeda Inamdar Senior College";
const DEPARTMENT = "Department of BCA Science";
const REMEMBER_KEY = "rememberedEmail";
const readRemembered = () => { try { return localStorage.getItem(REMEMBER_KEY) || ""; } catch { return ""; } };

const FEATURES = [
  { icon: Briefcase, label: "Discover Opportunities" },
  { icon: ClipboardCheck, label: "Apply & Track" },
  { icon: BarChart3, label: "Manage OJT Activities" },
  { icon: Award, label: "Get Certified" },
];

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(readRemembered);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(Boolean(readRemembered()));
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setInfo(""); setNeedsVerify(false);
    if (!email.trim() || !password) { setError("Enter your email and password."); return; }
    setBusy(true);
    try {
      const user = await signIn(email.trim(), password);
      try { if (remember) localStorage.setItem(REMEMBER_KEY, email.trim()); else localStorage.removeItem(REMEMBER_KEY); } catch { /* storage blocked: ignore */ }
      navigate(user.mustChangePassword ? PATHS.AUTH.CHANGE_PASSWORD : `${ROLE_PREFIX[user.role]}/dashboard`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setNeedsVerify(getErrorCode(err) === "EMAIL_NOT_VERIFIED");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try { await authService.resendVerification({ email: email.trim() }); setInfo("If the account exists, a new verification email was sent."); }
    catch (err) { setError(getErrorMessage(err)); }
  };

  return (
    <div className="flex min-h-screen bg-page">
      {/* Left: navy brand panel + campus photo (fixed navy brand look in both themes) */}
      <aside className="relative hidden flex-1 flex-col overflow-hidden bg-navy-950 text-white lg:flex">
        <div className="absolute inset-0 bg-gradient-to-b from-navy-800 via-navy-900 to-navy-950" aria-hidden="true" />
        <img
          src={campus}
          alt=""
          className="absolute inset-x-0 top-[33%] h-[50%] w-full object-cover object-center"
          style={{ WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)", maskImage: "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)" }}
        />
        <div className="relative flex items-center gap-4 bg-navy-950/40 px-8 py-4 backdrop-blur-sm">
          <LogoMark size={52} />
          <span className="leading-tight"><span className="block text-lg font-bold">{COLLEGE_NAME}</span><span className="block text-sm text-on-dark">{DEPARTMENT}</span></span>
          <span className="mx-2 h-10 w-px bg-white/25" aria-hidden="true" />
          <LogoMark size={44} />
          <span className="text-xl font-bold">{PORTAL_NAME}</span>
        </div>
        <div className="relative px-10 pt-14 text-center">
          <h1 className="m-0 text-5xl font-extrabold text-white">AISC <span className="text-cyan-300">OJT</span> Portal</h1>
          <span className="mx-auto mb-5 mt-4 block h-1 w-16 rounded-pill bg-cyan-300" aria-hidden="true" />
          <p className="mx-auto m-0 max-w-md text-lg leading-snug text-on-dark">A unified platform for Industry&ndash;Academic On-the-Job Training (OJT)</p>
        </div>
        <ul className="relative m-0 mt-auto grid list-none grid-cols-4 divide-x divide-white/20 p-0 px-8 pb-10 pt-6 text-center">
          {FEATURES.map(({ icon: Icon, label }) => (
            <li key={label} className="flex flex-col items-center gap-3 px-2 text-sm font-medium leading-snug">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-white/10 ring-1 ring-white/25"><Icon size={26} aria-hidden="true" /></span>
              {label}
            </li>
          ))}
        </ul>
      </aside>

      {/* Right: login card */}
      <main className="relative flex flex-1 items-center justify-center bg-page px-5 py-10 lg:-ml-16 lg:rounded-l-[4rem] lg:border-l-[6px] lg:border-cyan-400/70">
        <Link to={PATHS.PUBLIC.HOME} className="btn btn-sm btn-secondary absolute right-5 top-5 no-underline hover:no-underline"><Home size={16} aria-hidden="true" />Back to Home</Link>
        <div className="w-full max-w-xl rounded-[2rem] border border-line bg-surface p-8 shadow-card sm:p-10">
          <div className="mb-6 flex flex-col items-center text-center">
            <LogoMark size={64} />
            <p className="mb-0 mt-3 text-2xl font-extrabold text-heading">{PORTAL_NAME}</p>
            <h2 className="mb-1 mt-2 text-xl">Login to Your Account</h2>
            <p className="m-0 text-sm text-body">A single login for Students, Companies, Faculty Mentors, OJT Coordinators and Admins.</p>
          </div>

          <form onSubmit={submit} noValidate>
            {params.get("expired") && <Notice type="info">Your session expired. Please log in again.</Notice>}
            {params.get("verified") && <Notice type="success">Email verified. You can log in now.</Notice>}
            {params.get("reset") && <Notice type="success">Password changed. Log in with your new password.</Notice>}
            <Notice type="error">{error}</Notice>
            <Notice type="success">{info}</Notice>

            <label htmlFor="login-email" className="sr-only">Email</label>
            <span className="relative mb-4 block">
              <Mail size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-700" aria-hidden="true" />
              <input id="login-email" type="email" autoComplete="username" placeholder="Enter your email address" className="input h-12 pl-12" value={email} onChange={(e) => setEmail(e.target.value)} />
            </span>
            <label htmlFor="login-password" className="sr-only">Password</label>
            <span className="relative mb-4 block">
              <Lock size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-700" aria-hidden="true" />
              <input id="login-password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" className="input h-12 px-12" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShow((x) => !x)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-brand-700 hover:text-heading">
                {show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
              </button>
            </span>

            <div className="mb-5 flex items-center justify-between gap-3 text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-body">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-brand-500" />
                Remember me
              </label>
              <Link className="font-semibold text-link" to={PATHS.AUTH.FORGOT_PASSWORD}>Forgot Password?</Link>
            </div>

            <Button type="submit" icon={LogIn} loading={busy} className="w-full">Login</Button>
            {needsVerify && <Button variant="secondary" className="mt-3 w-full" onClick={resend}>Resend verification email</Button>}
          </form>

          <div className="my-6 flex items-center gap-4 text-sm text-body">
            <span className="h-px flex-1 bg-line" /> New to the portal? <span className="h-px flex-1 bg-line" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link to={`${PATHS.AUTH.REGISTER}?role=student`} className="flex items-center gap-3 rounded-lg border border-line bg-tint-blue-bg p-3 no-underline hover:no-underline">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-md bg-tint-blue-chip text-tint-blue-icon"><GraduationCap size={24} aria-hidden="true" /></span>
              <span className="leading-tight"><span className="block text-sm font-bold text-heading">Student Registration</span><span className="block text-caption text-muted">Create a student account</span></span>
            </Link>
            <Link to={`${PATHS.AUTH.REGISTER}?role=company`} className="flex items-center gap-3 rounded-lg border border-line bg-tint-green-bg p-3 no-underline hover:no-underline">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-md bg-tint-green-chip text-tint-green-icon"><Building2 size={24} aria-hidden="true" /></span>
              <span className="leading-tight"><span className="block text-sm font-bold text-heading">Company Registration</span><span className="block text-caption text-muted">Register your company</span></span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
