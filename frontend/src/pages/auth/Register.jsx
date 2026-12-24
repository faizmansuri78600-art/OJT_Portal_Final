// 4-step registration (Student + Company). Field names match backend/src/validators/auth.validator.js.
// Layout = the approved "Student Registration" design: navy brand panel on the left, stepper card on the right.
// Logic (FIELDS, validators, payload) is unchanged; only the markup/styling below the validators was redesigned.
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import * as authService from "../../services/authService.js";
import {
  ArrowLeft, ArrowRight, Award, BadgeCheck, BarChart3, BookOpen, Briefcase, Building2, Calendar, Check, ChevronDown, CircleCheck,
  Eye, EyeOff, Globe, GraduationCap, Hash, Home, IdCard, Info, Layers, Lock, Mail, Map, MapPin, Phone,
  School, Tag, Upload, User, UserPlus, Users,
} from "lucide-react";
import { LogoMark } from "../../components/layout/Logo.jsx";
import { PATHS } from "../../routes/paths.js";
import { cn } from "../../utils/cn.js";
import campus from "../../assets/login-campus.jpg";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_FILE = 5 * 1024 * 1024;
const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png"];

const STEPS = {
  student: ["Personal Details", "Academic Details", "Account Setup", "Review & Register"],
  company: ["Company Details", "Contact Details", "Account Setup", "Review & Register"],
};

// [name, label, type, options]
const FIELDS = {
  student: [
    [["name", "Full Name"], ["email", "Email Address", "email"], ["phone", "Mobile Number", "tel"], ["dateOfBirth", "Date of Birth", "date"],
      ["gender", "Gender", "radio", ["Male", "Female", "Other"]], ["address", "Address", "textarea"]],
    [["rollNumber", "Roll Number"], ["department", "Department"], ["year", "Year", "select", ["First Year", "Second Year", "Third Year"]]],
  ],
  company: [
    [["companyName", "Company / Organization Name"],
      ["companyType", "Company Type", "select", ["Private Limited", "Public Limited", "LLP", "Partnership", "Proprietorship", "Startup", "NGO", "Government", "Other"]],
      ["industry", "Industry / Domain", "select", ["IT / Software", "Finance", "Manufacturing", "Education", "Healthcare", "Retail", "Media", "Other"]],
      ["website", "Company Website (Optional)"],
      ["companySize", "Company Size", "select", ["1-10 employees", "11-50 employees", "51-200 employees", "201-500 employees", "500+ employees"]],
      ["registrationNumber", "Company Registration Number (Optional)"], ["description", "About the Company", "textarea"]],
    [["name", "Contact Person Name"], ["designation", "Designation (Optional)"], ["email", "Official Email", "email"], ["phone", "Mobile Number", "tel"],
      ["street", "Street Address (Optional)"], ["city", "City"], ["state", "State"], ["zipCode", "ZIP Code (Optional)"]],
  ],
};

export function normalizeWebsite(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

const need = (errors, data, key, message) => { if (!String(data[key] || "").trim()) errors[key] = message; };

function checkAccount(data) {
  const e = {};
  const p = data.password || "";
  if (p.length < 8 || p.length > 72 || !/[A-Za-z]/.test(p) || !/\d/.test(p)) e.password = "Use 8 to 72 characters with a letter and a number.";
  if (!data.confirmPassword || data.confirmPassword !== p) e.confirmPassword = "Passwords do not match.";
  return e;
}

export function validateStep(step, data) {
  const e = {};
  if (step === 0) {
    need(e, data, "name", "Enter your full name.");
    if (!EMAIL.test((data.email || "").trim())) e.email = "Enter a valid email address.";
    if (!/^\d{7,15}$/.test((data.phone || "").trim())) e.phone = "Enter a mobile number of 7 to 15 digits.";
    need(e, data, "dateOfBirth", "Select your date of birth.");
    need(e, data, "gender", "Select your gender.");
    if ((data.address || "").trim().length < 5) e.address = "Enter your address (at least 5 characters).";
  } else if (step === 1) {
    if (!/^[A-Za-z0-9\-/]{3,30}$/.test((data.rollNumber || "").trim())) e.rollNumber = "Use 3 to 30 letters, digits, - or /.";
    need(e, data, "department", "Enter your department.");
    need(e, data, "year", "Select your year.");
  } else if (step === 2) return checkAccount(data);
  return e;
}

export function validateCompanyStep(step, data) {
  const e = {};
  if (step === 0) {
    need(e, data, "companyName", "Enter the company name.");
    need(e, data, "companyType", "Select the company type.");
    need(e, data, "industry", "Select the industry.");
    need(e, data, "companySize", "Select the company size.");
    if ((data.description || "").trim().length < 50) e.description = "Write at least 50 characters about the company.";
  } else if (step === 1) {
    need(e, data, "name", "Enter the contact person name.");
    if (!EMAIL.test((data.email || "").trim())) e.email = "Enter a valid email address.";
    if (!/^\d{7,15}$/.test((data.phone || "").trim())) e.phone = "Enter a mobile number of 7 to 15 digits.";
    need(e, data, "city", "Enter the city.");
    need(e, data, "state", "Enter the state.");
  } else if (step === 2) return checkAccount(data);
  return e;
}

const COLLEGE_NAME = "Abeda Inamdar Senior College";
const DEPARTMENT = "Department of BCA Science";
const PORTAL_NAME = "AISC OJT Portal";

const OPTIONAL_FIELDS = new Set(["website", "registrationNumber", "designation", "street", "zipCode"]);
const isRequired = (name, label) => !OPTIONAL_FIELDS.has(name) && !/\(optional\)/i.test(label);

const ICONS = {
  name: User, email: Mail, phone: Phone, dateOfBirth: Calendar, address: MapPin, rollNumber: Hash, department: School, year: GraduationCap,
  companyName: Building2, companyType: Layers, industry: Tag, website: Globe, companySize: Users, registrationNumber: IdCard,
  description: Info, designation: BadgeCheck, street: MapPin, city: MapPin, state: Map, zipCode: Hash,
};
const STEP_ICONS = { student: [User, GraduationCap, Lock, CircleCheck], company: [Building2, Phone, Lock, CircleCheck] };

const PLACEHOLDERS = {
  student: {
    name: "Enter your full name", email: "Enter your college email (e.g. name@aisc.ac.in)", phone: "Enter 10-digit mobile number",
    dateOfBirth: "Select your date of birth", address: "Enter your current address", rollNumber: "Enter your roll number", department: "e.g. BCA Science",
  },
  company: {
    companyName: "Enter company name", website: "Enter website URL (e.g. www.company.com)", registrationNumber: "Enter registration number (e.g. CIN, GST, UDYAM)",
    description: "Briefly describe your company, its work, and areas of expertise (min. 50 characters)", name: "Enter contact person name", designation: "e.g. HR Manager",
    email: "Enter official email address", phone: "Enter 10-digit mobile number", street: "Enter street address", city: "Enter city",
    state: "Enter state", zipCode: "Enter ZIP code",
  },
};
const SELECT_PLACEHOLDERS = { year: "Select your year", companyType: "Select company type", industry: "Select industry / domain", companySize: "Select company size" };
const AUTOCOMPLETE = { name: "name", email: "email", phone: "tel", dateOfBirth: "bday", address: "street-address", city: "address-level2", state: "address-level1", zipCode: "postal-code" };

const PANEL = {
  student: {
    icon: GraduationCap, first: "Student",
    text: "Create your student account to explore OJT opportunities, apply, maintain your diary and get evaluated.",
    subtitle: "Register as a student to start your OJT journey.",
    features: [
      { icon: Briefcase, label: "Find & Apply for OJT Opportunities" },
      { icon: BookOpen, label: "Maintain Weekly Diary" },
      { icon: BarChart3, label: "Track Your Progress" },
      { icon: Award, label: "Get Evaluated & Certified" },
    ],
  },
  company: {
    icon: Building2, first: "Company",
    text: "Register your organization to post OJT opportunities, manage applications and collaborate with our students.",
    subtitle: "Register your company to collaborate with AISC students for OJT.",
    features: [
      { icon: Briefcase, label: "Post OJT Opportunities" },
      { icon: Users, label: "Review & Select Applications" },
      { icon: BarChart3, label: "Track Intern Progress" },
      { icon: Award, label: "Issue Evaluation & Certificate" },
    ],
  },
};

// Date input that shows the placeholder from the design until it is used (then it becomes a native date picker)
function DateInput({ id, value, onChange, className, placeholder }) {
  const [focused, setFocused] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <input
      id={id} className={className} value={value} onChange={onChange} placeholder={placeholder} autoComplete="bday"
      type={focused || value ? "date" : "text"} min="1950-01-01" max={today}
      onFocus={(e) => { setFocused(true); const el = e.target; setTimeout(() => { try { el.showPicker?.(); } catch { /* needs a user gesture: ignore */ } }, 0); }}
      onBlur={() => setFocused(false)}
    />
  );
}

function Stepper({ steps, current }) {
  return (
    <ol className="m-0 mb-6 flex list-none p-0" aria-label="Registration progress">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center text-center" aria-current={active ? "step" : undefined}>
            {i > 0 && <span aria-hidden="true" className={cn("absolute right-1/2 top-5 h-0.5 w-full", i <= current ? "bg-brand-500" : "bg-line")} />}
            <span className={cn(
              "relative z-10 grid h-11 w-11 place-items-center rounded-full border-2 text-base font-bold transition",
              (active || done) ? "border-brand-700 bg-brand-700 text-white" : "border-ice-400 bg-surface text-heading",
              active && "shadow-glow",
            )}>
              {done ? <Check size={20} aria-hidden="true" /> : i + 1}
            </span>
            <span className={cn("mt-2 px-1 text-xs leading-tight sm:text-sm", active ? "font-bold text-heading" : "font-medium text-body")}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function Register() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get("role") === "company" ? "company" : "student");
  const [step, setStep] = useState(0);
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});
  const [file, setFile] = useState(null);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  const check = role === "student" ? validateStep : validateCompanyStep;
  const set = (name, value) => { setData((d) => ({ ...d, [name]: value })); setErrors((e) => ({ ...e, [name]: "" })); };

  const switchRole = (r) => { setRole(r); setStep(0); setData({}); setErrors({}); setFile(null); setMessage(""); };

  const next = () => {
    const found = check(step, data);
    if (role === "company" && step === 1 && !file) found.proof = "Upload your company proof letter.";
    setErrors(found);
    if (!Object.keys(found).length) { setMessage(""); setStep((s) => s + 1); }
  };

  const pickFile = (event) => {
    const f = event.target.files?.[0] || null;
    if (f && (!FILE_TYPES.includes(f.type) || f.size > MAX_FILE)) {
      event.target.value = "";
      setFile(null);
      setErrors((e) => ({ ...e, proof: "Only PDF, JPG or PNG up to 5 MB." }));
      return;
    }
    setFile(f);
    setErrors((e) => ({ ...e, proof: "" }));
  };

  const values = () => {
    const out = {};
    FIELDS[role].flat().forEach(([name]) => {
      const v = String(data[name] || "").trim();
      if (v) out[name] = name === "website" ? normalizeWebsite(v) : v;
    });
    return out;
  };

  const submit = async () => {
    setBusy(true);
    setMessage("");
    try {
      const base = { role: role === "student" ? "Student" : "CompanyCoordinator", ...values(), password: data.password };
      if (role === "student") await authService.register(base);
      else {
        const fd = new FormData();
        Object.entries(base).forEach(([k, v]) => fd.append(k, v));
        if (file) fd.append("proof", file);
        await authService.register(fd);
      }
      setDone(true);
    } catch (error) {
      setMessage(error?.response?.data?.message || "Could not register. Check the server and try again.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      await authService.resendVerification({ email: data.email.trim() });
      setMessage("Verification email sent again.");
    } catch (error) {
      setMessage(error?.response?.data?.message || "Could not send the email.");
    }
  };

  const panel = PANEL[role];
  const steps = STEPS[role];
  const StepIcon = STEP_ICONS[role][step];
  const title = role === "student" ? "Student Registration" : "Company Registration";

  const errorText = (name) => errors[name] && <p className="error-text" role="alert">{errors[name]}</p>;
  const star = (on) => on && <span className="text-danger-text" aria-hidden="true"> *</span>;
  // "Company Website (Optional)": the (Optional) part is shown in normal weight, as in the design
  const labelText = (label, req) => {
    const m = label.match(/^(.*?)\s*\(optional\)\s*$/i);
    return <>{m ? m[1] : label}{m && <span className="font-normal"> (Optional)</span>}{star(req)}</>;
  };
  const control = (name, error) => cn("input pl-11", error && "input-error");

  const field = ([name, label, type = "text", options]) => {
    const Icon = ICONS[name] || User;
    const req = isRequired(name, label);
    const ph = PLACEHOLDERS[role][name];
    const wrap = name === "description" ? "sm:col-span-2" : "";
    if (type === "radio") {
      return (
        <fieldset key={name} className={cn("m-0 mb-1 min-w-0 border-0 p-0", wrap)}>
          <legend className="label p-0">{labelText(label, req)}</legend>
          <div className="flex h-control items-center gap-6">
            {options.map((o) => (
              <label key={o} className="flex cursor-pointer items-center gap-2 text-sm font-medium text-heading">
                <input type="radio" name={name} checked={data[name] === o} onChange={() => set(name, o)} className="h-5 w-5 accent-brand-500" />{o}
              </label>
            ))}
          </div>
          {errorText(name)}
        </fieldset>
      );
    }
    const iconCls = cn("pointer-events-none absolute left-3.5 text-muted", type === "textarea" ? "top-3.5" : "top-1/2 -translate-y-1/2");
    let el;
    if (type === "select") {
      el = (
        <>
          <select id={name} className={cn("select appearance-none pl-11 pr-10", errors[name] && "input-error", !data[name] && "text-muted")} value={data[name] || ""} onChange={(e) => set(name, e.target.value)}>
            <option value="">{SELECT_PLACEHOLDERS[name] || "Select"}</option>
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <ChevronDown size={20} aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-heading" />
        </>
      );
    } else if (type === "textarea") {
      el = <textarea id={name} rows={3} placeholder={ph} className={cn("textarea min-h-[88px] resize-none pl-11", errors[name] && "input-error")} value={data[name] || ""} onChange={(e) => set(name, e.target.value)} />;
    } else if (type === "date") {
      el = <DateInput id={name} placeholder={ph} className={control(name, errors[name])} value={data[name] || ""} onChange={(e) => set(name, e.target.value)} />;
    } else if (type === "tel") {
      el = <input id={name} type="tel" inputMode="numeric" maxLength={15} autoComplete="tel" placeholder={ph} className={control(name, errors[name])} value={data[name] || ""} onChange={(e) => set(name, e.target.value.replace(/\D/g, ""))} />;
    } else {
      el = <input id={name} type={type} autoComplete={AUTOCOMPLETE[name]} placeholder={ph} className={control(name, errors[name])} value={data[name] || ""} onChange={(e) => set(name, e.target.value)} />;
    }
    return (
      <div key={name} className={cn("mb-1", wrap)}>
        <label htmlFor={name} className="label">{labelText(label, req)}</label>
        <span className="relative block">
          <Icon size={20} aria-hidden="true" className={iconCls} />
          {el}
        </span>
        {errorText(name)}
      </div>
    );
  };

  const PanelIcon = panel.icon;
  const shell = (card) => (
    <div className="flex min-h-screen flex-col bg-page lg:flex-row">
      {/* Left brand panel (navy in both themes) */}
      <aside className="relative hidden flex-1 flex-col overflow-hidden bg-navy-950 text-white lg:flex">
        <div className="absolute inset-0 bg-gradient-to-b from-navy-800 via-navy-900 to-navy-950" aria-hidden="true" />
        <img src={campus} alt="" className="absolute inset-x-0 bottom-0 h-[52%] w-full object-cover object-bottom" />
        <div className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-b from-navy-900 via-navy-900/30 to-transparent" aria-hidden="true" />

        <header className="relative flex items-center gap-4 bg-navy-950/40 px-8 py-4 backdrop-blur-sm">
          <LogoMark size={48} />
          <span className="leading-tight">
            <span className="block text-lg font-bold">{COLLEGE_NAME}</span>
            <span className="block text-sm text-on-dark">{DEPARTMENT}</span>
          </span>
          <span className="mx-3 h-10 w-px bg-on-dark/40" aria-hidden="true" />
          <LogoMark size={40} />
          <span className="text-xl font-extrabold">{PORTAL_NAME}</span>
        </header>

        <div className="relative px-10 pt-12">
          <div className="flex items-center gap-4">
            <PanelIcon size={64} strokeWidth={1.5} aria-hidden="true" className="flex-none" />
            <p className="m-0 text-5xl font-extrabold leading-tight" role="presentation">
              {panel.first}<br /><span className="text-cyan-300">Registration</span>
            </p>
          </div>
          <span className="mb-4 mt-4 block h-1 w-16 rounded-pill bg-cyan-300" aria-hidden="true" />
          <p className="m-0 max-w-sm text-lg leading-snug text-on-dark">{panel.text}</p>
          <ul className="m-0 mt-6 grid list-none gap-4 p-0">
            {panel.features.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-4 text-base font-semibold">
                <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-navy-950/30 ring-1 ring-white/25"><Icon size={22} aria-hidden="true" /></span>
                {label}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Small screens: compact navy bar */}
      <header className="flex items-center justify-between gap-3 bg-navy-900 px-4 py-3 text-white lg:hidden">
        <span className="flex items-center gap-3"><LogoMark size={36} /><span className="text-base font-extrabold">{PORTAL_NAME}</span></span>
        <Link to={PATHS.PUBLIC.HOME} className="btn btn-sm btn-outline no-underline hover:no-underline"><Home size={16} aria-hidden="true" />Home</Link>
      </header>

      {/* Right registration section */}
      <main className="relative flex flex-1 items-start justify-center bg-page px-4 pb-10 pt-6 lg:-ml-16 lg:items-center lg:rounded-l-[4rem] lg:border-l-[6px] lg:border-cyan-400/70 lg:px-10 lg:py-16">
        <Link
          to={PATHS.PUBLIC.HOME}
          className="btn btn-sm btn-secondary absolute right-5 top-5 hidden !border-[1.5px] !border-solid !border-link no-underline hover:no-underline lg:inline-flex"
        >
          <Home size={16} aria-hidden="true" />
          Back to Home
        </Link>
        {card}
      </main>
    </div>
  );

  if (done) {
    return shell(
      <section className="w-full max-w-md rounded-xl border border-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success-bg text-success-text"><Mail size={30} aria-hidden="true" /></span>
        <h1 className="mb-2 mt-4 text-2xl font-bold text-heading">Check your email</h1>
        <p className="mb-4 mt-0 text-sm text-muted">Open the verification link sent to {data.email}. The link is valid for 24 hours.</p>
        {message && <p role="status" className="text-sm text-body">{message}</p>}
        <button type="button" onClick={resend} className="mb-5 text-sm font-semibold text-link underline">Resend verification email</button>
        <div><Link to="/login" className="btn btn-primary rounded-lg no-underline hover:no-underline">Go to Login</Link></div>
      </section>,
    );
  }

  return shell(
    <section className="w-full max-w-3xl rounded-xl border border-line bg-surface p-5 shadow-card sm:p-8">
      <header className="mb-5 flex flex-col items-center text-center">
        <span className="flex items-center gap-3"><LogoMark size={44} /><span className="text-2xl font-extrabold text-heading">{PORTAL_NAME}</span></span>
        <h2 className="mb-1 mt-3 text-2xl font-bold text-heading">{title}</h2>
        <p className="m-0 text-sm text-body">{panel.subtitle}</p>
      </header>

      <Stepper steps={steps} current={step} />

      <form noValidate onSubmit={(e) => { e.preventDefault(); if (step < 3) next(); else submit(); }}>
        <div className="overflow-hidden rounded-lg border border-line">
          <div className="flex items-center justify-between gap-3 bg-section-head px-4 py-3">
            <h3 className="m-0 flex items-center gap-2.5 text-xl font-bold text-heading"><StepIcon size={24} aria-hidden="true" />{steps[step]}</h3>
            <span className="text-sm font-semibold text-heading">Step {step + 1} of 4</span>
          </div>

          <div className="bg-surface px-4 pb-3 pt-5">
            {step < 2 && <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">{FIELDS[role][step].map(field)}</div>}

            {step === 1 && role === "company" && (
              <div className="mt-3">
                <label htmlFor="proof" className="label">Company Proof Letter (required, PDF/JPG/PNG, 5 MB)</label>
                <label htmlFor="proof" className="flex cursor-pointer items-center gap-3 rounded-md border border-dashed border-line bg-surface-alt px-4 py-3 text-sm text-body">
                  <Upload size={20} aria-hidden="true" className="flex-none text-muted" />
                  <span className="min-w-0 break-words">{file ? `Selected: ${file.name}` : "Choose a file to upload"}</span>
                </label>
                <input id="proof" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pickFile} className="sr-only" />
                {errorText("proof")}
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
                {[["password", "Password", "Create a password"], ["confirmPassword", "Confirm Password", "Re-enter your password"]].map(([name, label, ph], i) => (
                  <div key={name} className="mb-1">
                    <label htmlFor={name} className="label">{label}{star(true)}</label>
                    <span className="relative block">
                      <Lock size={20} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                      <input id={name} type={show ? "text" : "password"} autoComplete="new-password" placeholder={ph}
                        className={cn("input pl-11", i === 0 && "pr-11", errors[name] && "input-error")}
                        value={data[name] || ""} onChange={(e) => set(name, e.target.value)} />
                      {i === 0 && (
                        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:text-heading">
                          {show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                        </button>
                      )}
                    </span>
                    {i === 0 && !errors[name] && <p className="hint-text">8 to 72 characters with a letter and a number</p>}
                    {errorText(name)}
                  </div>
                ))}
              </div>
            )}

            {step === 3 && (
              <dl className="m-0 grid gap-x-6 gap-y-3 rounded-lg border border-line bg-surface-alt px-4 py-3 sm:grid-cols-2">
                {FIELDS[role].flat().filter(([name]) => values()[name]).map(([name, label]) => (
                  <div key={name} className={name === "description" ? "sm:col-span-2" : ""}>
                    <dt className="text-caption text-muted">{label.replace(/\s*\(optional\)\s*$/i, "")}</dt>
                    <dd className="m-0 break-words text-sm font-semibold text-heading">{values()[name]}</dd>
                  </div>
                ))}
              </dl>
            )}

            {message && <p role="alert" className="mb-0 mt-4 text-sm font-medium text-danger-text">{message}</p>}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          {step > 0
            ? <button type="button" className="btn btn-outline rounded-lg" onClick={() => { setStep(step - 1); setErrors({}); setMessage(""); }}><ArrowLeft size={18} aria-hidden="true" />Back</button>
            : <span />}
          {step < 3
            ? <button key="next" type="button" className="btn btn-primary min-w-[8.5rem] rounded-lg px-8 text-base" onClick={next}>Next<ArrowRight size={20} aria-hidden="true" /></button>
            : <button key="register" type="submit" className="btn btn-primary min-w-[8.5rem] rounded-lg px-8 text-base" disabled={busy}>{busy ? "Registering..." : <><UserPlus size={18} aria-hidden="true" />Register</>}</button>}
        </div>
      </form>

      <p className="mb-0 mt-5 text-center text-sm text-body">
        Already have an account? <Link to="/login" className="font-bold text-link">Sign In</Link>
        <span aria-hidden="true"> · </span>
        <button type="button" className="font-semibold text-link underline" onClick={() => switchRole(role === "student" ? "company" : "student")}>
          {role === "student" ? "Company? Register here" : "Student? Register here"}
        </button>
      </p>
    </section>,
  );
}
