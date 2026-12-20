import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Award, BarChart3, BookOpen, Briefcase, Building2, Calendar, Check, Eye, EyeOff, FileText, Globe, GraduationCap, Hash, Home, Layers, Lock, Mail, MapPin, Phone, Tag, User, UserPlus, Users } from "lucide-react";
import { ROLES } from "../../constants/roles.js";
import { getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";
import { Button, Card, Field, Textarea } from "../../components/common";
import Notice from "../../components/common/Notice.jsx";
import { LogoMark } from "../../components/layout/Logo.jsx";
import campus from "../../assets/login-campus.jpg";

// OWNER: Junaid
// Route: /register (full screen like /login, OUTSIDE AuthLayout)   POST /auth/register.
// Student and Company: both a 4-step wizard (Student: JSON. Company: FormData + optional proof file "proof").
// The backend rejects empty strings for optional fields, so empty values are never sent.
// Inputs carry "border-solid": the old .input rule in app.css uses an undefined --color-border and would hide the border.
const PORTAL_NAME = "AISC OJT Portal";
const COLLEGE_NAME = "Abeda Inamdar Senior College";
const DEPARTMENT = "Department of BCA Science";

const STUDENT_STEPS = ["Personal Details", "Academic Details", "Account Setup", "Review & Register"];
const COMPANY_STEPS = ["Company Details", "Contact Details", "Account Setup", "Review & Register"];
const YEARS = ["First Year", "Second Year", "Third Year"];
const GENDERS = ["Male", "Female", "Other"];
const COMPANY_TYPES = ["Private Limited", "Public Limited", "Partnership", "Proprietorship", "Startup", "NGO / Non-Profit", "Government", "Other"];
const INDUSTRIES = ["IT / Software", "Web & App Development", "Data & AI", "Cyber Security", "Networking & Cloud", "Digital Marketing", "E-commerce", "Banking & Finance", "Education", "Healthcare", "Manufacturing", "Other"];
const COMPANY_SIZES = ["1-10 employees", "11-50 employees", "51-200 employees", "201-500 employees", "500+ employees"];
const STUDENT_POINTS = [
  { icon: Briefcase, label: "Find & Apply for OJT Opportunities" },
  { icon: BookOpen, label: "Maintain Weekly Diary" },
  { icon: BarChart3, label: "Track Your Progress" },
  { icon: Award, label: "Get Evaluated & Certified" },
];
const COMPANY_POINTS = [
  { icon: Briefcase, label: "Post OJT Opportunities" },
  { icon: Users, label: "Review & Select Applications" },
  { icon: BarChart3, label: "Track Intern Progress" },
  { icon: Award, label: "Issue Evaluation & Certificate" },
];

const EMPTY = {
  name: "", email: "", phone: "", dateOfBirth: "", gender: "", address: "",
  rollNumber: "", department: "BCA", year: "",
  password: "", confirm: "",
  companyName: "", companyType: "", industry: "", website: "", registrationNumber: "", companySize: "", description: "",
  designation: "", street: "", city: "", state: "", zipCode: "",
};
// Optional company fields: sent only when filled (the backend rejects empty strings).
const COMPANY_OPTIONAL = ["designation", "street", "city", "state", "zipCode", "website", "registrationNumber"];
const COMPANY_REQUIRED_EXTRA = ["description", "companyType", "industry", "companySize", "phone"];

const todayISO = () => new Date().toISOString().slice(0, 10);

// Pure checks (also used by the tests). Returns { field: message }.
export function validateStep(step, f) {
  const e = {};
  if (step === 0) {
    if (f.name.trim().length < 2) e.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
    if (!/^[0-9]{10}$/.test(f.phone.trim())) e.phone = "Enter a 10-digit mobile number.";
    if (!f.dateOfBirth) e.dateOfBirth = "Select your date of birth.";
    else if (f.dateOfBirth > todayISO() || f.dateOfBirth < "1950-01-01") e.dateOfBirth = "Enter a valid date of birth.";
    if (!GENDERS.includes(f.gender)) e.gender = "Select your gender.";
    if (f.address.trim().length < 5) e.address = "Enter your current address (at least 5 characters).";
  }
  if (step === 1) {
    if (!/^[A-Za-z0-9\-/]{3,30}$/.test(f.rollNumber.trim())) e.rollNumber = "Enter your roll number (3 to 30 letters, digits, - or /).";
    if (f.department.trim().length < 2) e.department = "Enter your department.";
    if (!YEARS.includes(f.year)) e.year = "Select your year.";
  }
  if (step === 2) Object.assign(e, passwordProblems(f));
  return e;
}

const passwordProblems = (f) => {
  const e = {};
  if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = "At least 8 characters with a letter and a number.";
  if (f.confirm !== f.password) e.confirm = "Passwords do not match.";
  return e;
};

export function validateCompanyStep(step, f) {
  const e = {};
  if (step === 0) {
    if (f.companyName.trim().length < 2) e.companyName = "Enter the company name.";
    if (!COMPANY_TYPES.includes(f.companyType)) e.companyType = "Select the company type.";
    if (!f.industry) e.industry = "Select the industry / domain.";
    if (!COMPANY_SIZES.includes(f.companySize)) e.companySize = "Select the company size.";
    if (f.website.trim() && !/^(https?:\/\/)?[^\s/.]+\.[^\s]+$/i.test(f.website.trim())) e.website = "Enter a valid website (e.g. www.company.com).";
    if (f.registrationNumber.trim() && !/^[A-Za-z0-9\-/ ]{3,40}$/.test(f.registrationNumber.trim())) e.registrationNumber = "3 to 40 letters, digits, - or /.";
    if (f.description.trim().length < 50) e.description = `Write at least 50 characters (${f.description.trim().length}/50).`;
  }
  if (step === 1) {
    if (f.name.trim().length < 2) e.name = "Enter the contact person's name.";
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
    if (!/^[0-9]{10}$/.test(f.phone.trim())) e.phone = "Enter a 10-digit mobile number.";
    if (f.city.trim().length < 2) e.city = "Enter the city.";
    if (f.state.trim().length < 2) e.state = "Enter the state.";
    if (f.zipCode.trim() && !/^[0-9A-Za-z\- ]{3,12}$/.test(f.zipCode.trim())) e.zipCode = "Enter a valid PIN code.";
  }
  if (step === 2) Object.assign(e, passwordProblems(f));
  return e;
}

// Add https:// when the user typed www.company.com (the backend needs a full http(s) URL).
export const normalizeWebsite = (w) => { const t = w.trim(); return !t ? "" : /^https?:\/\//i.test(t) ? t : `https://${t}`; };

// Input with a leading icon (design: icon inside the field)
function IconInput({ icon: Icon, label, error, hint, required, id, className = "", ...rest }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={id}>
      <span className="relative block">
        <Icon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-700" aria-hidden="true" />
        <input id={id} aria-invalid={Boolean(error)} className={`input border-solid h-11 pl-11 ${error ? "input-error" : ""} ${className}`} {...rest} />
      </span>
    </Field>
  );
}

function PasswordInput({ label, id, error, value, onChange, hint }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error} hint={hint} required htmlFor={id}>
      <span className="relative block">
        <Lock size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-700" aria-hidden="true" />
        <input id={id} type={show ? "text" : "password"} autoComplete="new-password" value={value} onChange={onChange} aria-invalid={Boolean(error)} className={`input border-solid h-11 px-11 ${error ? "input-error" : ""}`} />
        <button type="button" onClick={() => setShow((x) => !x)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-brand-700 hover:text-heading">
          {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </span>
    </Field>
  );
}

// Select with a leading icon
function IconSelect({ icon: Icon, label, error, required, id, options, placeholder, ...rest }) {
  return (
    <Field label={label} error={error} required={required} htmlFor={id}>
      <span className="relative block">
        <Icon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-700" aria-hidden="true" />
        <select id={id} aria-invalid={Boolean(error)} className={`select h-11 pl-11 ${error ? "input-error" : ""}`} {...rest}>
          <option value="">{placeholder}</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </span>
    </Field>
  );
}

function Stepper({ steps, step }) {
  return (
    <ol className="m-0 mb-6 grid list-none grid-cols-4 gap-1 p-0" aria-label="Registration steps">
      {steps.map((label, i) => {
        const done = i < step, current = i === step;
        return (
          <li key={label} className="relative flex flex-col items-center gap-2 text-center" aria-current={current ? "step" : undefined}>
            {i > 0 && <span className={`absolute right-1/2 top-4 -z-0 h-0.5 w-full ${i <= step ? "bg-brand-500" : "bg-line"}`} aria-hidden="true" />}
            <span className={`relative z-10 grid h-9 w-9 place-items-center rounded-full border-2 text-sm font-bold ${done || current ? "border-brand-500 bg-brand-500 text-white" : "border-line bg-surface text-body"}`}>
              {done ? <Check size={16} aria-hidden="true" /> : i + 1}
            </span>
            <span className={`text-caption leading-tight ${current ? "font-bold text-heading" : "text-muted"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function ReviewRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2 text-sm last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 break-words text-right font-semibold text-heading">{value}</dd>
    </div>
  );
}

export default function Register() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get("role") === "company" ? ROLES.COMPANY : ROLES.STUDENT); // /register?role=company from Home / Login
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [proof, setProof] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  const isStudent = role === ROLES.STUDENT;
  const steps = isStudent ? STUDENT_STEPS : COMPANY_STEPS;
  const check = (s, f) => (isStudent ? validateStep(s, f) : validateCompanyStep(s, f));
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const switchRole = (r) => { setRole(r); setStep(0); setErrors({}); setError(""); };

  const next = () => {
    const found = check(step, form);
    setErrors(found);
    if (!Object.keys(found).length) setStep((s) => s + 1);
  };
  const back = () => { setErrors({}); setError(""); setStep((s) => Math.max(0, s - 1)); };

  const send = async (payload, email) => {
    setBusy(true);
    setError("");
    try {
      await authService.register(payload);
      setDone(email);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = (ev) => {
    ev.preventDefault();
    if (step < 3) return next(); // Enter key moves to the next step
    // Re-check every step before sending, and jump back to the first broken one.
    for (let s = 0; s < 3; s += 1) {
      const found = check(s, form);
      if (Object.keys(found).length) { setErrors(found); setStep(s); return; }
    }
    const base = { role, name: form.name.trim(), email: form.email.trim(), password: form.password };
    if (isStudent) {
      send({
        ...base, rollNumber: form.rollNumber.trim(), department: form.department.trim(),
        phone: form.phone.trim(), dateOfBirth: form.dateOfBirth, gender: form.gender, address: form.address.trim(), year: form.year,
      }, base.email);
      return;
    }
    const payload = new FormData();
    const fields = { ...base, companyName: form.companyName.trim() };
    COMPANY_REQUIRED_EXTRA.concat("companyType", "industry", "companySize").forEach((k) => { fields[k] = form[k].trim(); });
    Object.entries(fields).forEach(([k, v]) => payload.append(k, v));
    COMPANY_OPTIONAL.forEach((k) => {
      const v = k === "website" ? normalizeWebsite(form.website) : form[k].trim();
      if (v) payload.append(k, v);
    });
    if (proof) payload.append("proof", proof);
    send(payload, base.email);
  };

  const studentStep = () => {
    if (step === 0) {
      return (
        <div className="grid gap-x-4 sm:grid-cols-2">
          <IconInput id="reg-name" icon={User} label="Full Name" required placeholder="Enter your full name" value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" />
          <IconInput id="reg-email" icon={Mail} label="Email Address" required type="email" placeholder="Enter your college email (e.g. name@aisc.ac.in)" value={form.email} onChange={set("email")} error={errors.email} autoComplete="username" />
          <IconInput id="reg-phone" icon={Phone} label="Mobile Number" required type="tel" inputMode="numeric" maxLength={10} placeholder="Enter 10-digit mobile number" value={form.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" />
          <IconInput id="reg-dob" icon={Calendar} label="Date of Birth" required type="date" max={todayISO()} value={form.dateOfBirth} onChange={set("dateOfBirth")} error={errors.dateOfBirth} autoComplete="bday" />
          <Field label="Gender" required error={errors.gender}>
            <div role="radiogroup" aria-label="Gender" className="flex flex-wrap gap-5 pt-2">
              {GENDERS.map((g) => (
                <label key={g} className="flex cursor-pointer items-center gap-2 text-sm text-body">
                  <input type="radio" name="gender" value={g} checked={form.gender === g} onChange={set("gender")} className="h-4 w-4 accent-brand-500" />
                  {g}
                </label>
              ))}
            </div>
          </Field>
          <Textarea label="Address" required rows={3} placeholder="Enter your current address" maxLength={200} value={form.address} onChange={set("address")} error={errors.address} />
        </div>
      );
    }
    if (step === 1) {
      return (
        <div className="grid gap-x-4 sm:grid-cols-2">
          <IconInput id="reg-roll" icon={Hash} label="Roll Number" required placeholder="e.g. BCA23-001" value={form.rollNumber} onChange={set("rollNumber")} error={errors.rollNumber} />
          <IconInput id="reg-dept" icon={GraduationCap} label="Department" required placeholder="e.g. BCA" value={form.department} onChange={set("department")} error={errors.department} />
          <IconSelect id="reg-year" icon={Calendar} label="Year" required placeholder="Select your year" options={YEARS} value={form.year} onChange={set("year")} error={errors.year} />
        </div>
      );
    }
    if (step === 2) return accountStep();
    return (
      <>
        <dl className="m-0">
          <ReviewRow label="Full Name" value={form.name} />
          <ReviewRow label="Email" value={form.email} />
          <ReviewRow label="Mobile" value={form.phone} />
          <ReviewRow label="Date of Birth" value={form.dateOfBirth} />
          <ReviewRow label="Gender" value={form.gender} />
          <ReviewRow label="Address" value={form.address} />
          <ReviewRow label="Roll Number" value={form.rollNumber.toUpperCase()} />
          <ReviewRow label="Department" value={form.department} />
          <ReviewRow label="Year" value={form.year} />
        </dl>
        <p className="mb-0 mt-3 text-caption text-muted">After you register we send a verification link to your email. The college coordinator then verifies your student account.</p>
      </>
    );
  };

  const accountStep = () => (
    <div className="grid gap-x-4 sm:grid-cols-2">
      <PasswordInput id="reg-password" label="Password" value={form.password} onChange={set("password")} error={errors.password} hint="At least 8 characters with a letter and a number." />
      <PasswordInput id="reg-confirm" label="Confirm Password" value={form.confirm} onChange={set("confirm")} error={errors.confirm} />
    </div>
  );

  const companyStep = () => {
    if (step === 0) {
      return (
        <div className="grid gap-x-4 sm:grid-cols-2">
          <IconInput id="reg-company" icon={Building2} label="Company / Organization Name" required placeholder="Enter company name" value={form.companyName} onChange={set("companyName")} error={errors.companyName} autoComplete="organization" />
          <IconSelect id="reg-type" icon={Layers} label="Company Type" required placeholder="Select company type" options={COMPANY_TYPES} value={form.companyType} onChange={set("companyType")} error={errors.companyType} />
          <IconSelect id="reg-industry" icon={Tag} label="Industry / Domain" required placeholder="Select industry / domain" options={INDUSTRIES} value={form.industry} onChange={set("industry")} error={errors.industry} />
          <IconInput id="reg-website" icon={Globe} label="Company Website (Optional)" placeholder="Enter website URL (e.g. www.company.com)" value={form.website} onChange={set("website")} error={errors.website} autoComplete="url" />
          <IconInput id="reg-regno" icon={FileText} label="Company Registration Number (Optional)" placeholder="Enter registration number (e.g. CIN, GST, UDYAM)" maxLength={40} value={form.registrationNumber} onChange={set("registrationNumber")} error={errors.registrationNumber} />
          <IconSelect id="reg-size" icon={Users} label="Company Size" required placeholder="Select company size" options={COMPANY_SIZES} value={form.companySize} onChange={set("companySize")} error={errors.companySize} />
          <Textarea fieldClassName="sm:col-span-2" label="About the Company" required rows={3} maxLength={1000} placeholder="Briefly describe your company, its work, and areas of expertise (min. 50 characters)" value={form.description} onChange={set("description")} error={errors.description} />
        </div>
      );
    }
    if (step === 1) {
      return (
        <div className="grid gap-x-4 sm:grid-cols-2">
          <IconInput id="reg-contact" icon={User} label="Contact Person Name" required placeholder="Enter contact person's full name" value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" />
          <IconInput id="reg-designation" icon={Briefcase} label="Designation (Optional)" placeholder="e.g. HR Manager" maxLength={80} value={form.designation} onChange={set("designation")} />
          <IconInput id="reg-email" icon={Mail} label="Official Email Address" required type="email" placeholder="Enter official email (e.g. hr@company.com)" value={form.email} onChange={set("email")} error={errors.email} autoComplete="username" />
          <IconInput id="reg-phone" icon={Phone} label="Mobile Number" required type="tel" inputMode="numeric" maxLength={10} placeholder="Enter 10-digit mobile number" value={form.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" />
          <IconInput id="reg-street" icon={MapPin} label="Street / Area (Optional)" placeholder="Enter street or area" maxLength={150} value={form.street} onChange={set("street")} />
          <IconInput id="reg-city" icon={MapPin} label="City" required placeholder="Enter city" maxLength={80} value={form.city} onChange={set("city")} error={errors.city} />
          <IconInput id="reg-state" icon={MapPin} label="State" required placeholder="Enter state" maxLength={80} value={form.state} onChange={set("state")} error={errors.state} />
          <IconInput id="reg-zip" icon={Hash} label="PIN Code (Optional)" placeholder="Enter PIN code" maxLength={12} value={form.zipCode} onChange={set("zipCode")} error={errors.zipCode} />
        </div>
      );
    }
    if (step === 2) return accountStep();
    return (
      <>
        <dl className="m-0">
          <ReviewRow label="Company" value={form.companyName} />
          <ReviewRow label="Company Type" value={form.companyType} />
          <ReviewRow label="Industry / Domain" value={form.industry} />
          <ReviewRow label="Company Size" value={form.companySize} />
          <ReviewRow label="Website" value={normalizeWebsite(form.website)} />
          <ReviewRow label="Registration Number" value={form.registrationNumber} />
          <ReviewRow label="Contact Person" value={form.name} />
          <ReviewRow label="Designation" value={form.designation} />
          <ReviewRow label="Email" value={form.email} />
          <ReviewRow label="Mobile" value={form.phone} />
          <ReviewRow label="Address" value={[form.street, form.city, form.state, form.zipCode].map((x) => x.trim()).filter(Boolean).join(", ")} />
        </dl>
        <Field className="mb-0 mt-4" label="Proof document (optional)" htmlFor="reg-proof" hint="Registration certificate, GST or similar. PDF, JPG or PNG, max 5 MB.">
          <input id="reg-proof" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setProof(e.target.files?.[0] || null)} className="input border-solid" />
        </Field>
        <p className="mb-0 mt-3 text-caption text-muted">After you register we send a verification link to your email. The college coordinator then approves your company before you can post opportunities.</p>
      </>
    );
  };

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page px-5 py-10">
        <Card className="w-full max-w-md">
          <h1 className="mt-0">Check your email</h1>
          <p className="text-body">We sent a verification link to <strong>{done}</strong>. Open it within 24 hours to activate your account.{!isStudent && " After that, the college coordinator must approve your company before you can post opportunities."}</p>
          <Link className="text-link" to={PATHS.AUTH.LOGIN}>Back to login</Link>
        </Card>
      </div>
    );
  }

  const last = step === 3;
  const points = isStudent ? STUDENT_POINTS : COMPANY_POINTS;
  const HeadIcon = isStudent ? GraduationCap : Building2;
  return (
    <div className="flex min-h-screen bg-page">
      {/* Left: navy brand panel (fixed navy look in both themes). Text on top, campus photo in its own block below. */}
      <aside className="relative hidden w-[42%] max-w-xl flex-none flex-col overflow-hidden bg-navy-950 text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="absolute inset-0 bg-gradient-to-b from-navy-800 via-navy-900 to-navy-950" aria-hidden="true" />
        <div className="relative flex items-center gap-4 bg-navy-950/40 px-8 py-4 backdrop-blur-sm">
          <LogoMark size={48} />
          <span className="leading-tight"><span className="block text-lg font-bold">{COLLEGE_NAME}</span><span className="block text-sm text-on-dark">{DEPARTMENT}</span></span>
        </div>
        <div className="relative px-10 pt-10">
          <div className="flex items-center gap-4">
            <HeadIcon size={52} aria-hidden="true" />
            <h1 className="m-0 text-4xl font-extrabold leading-tight text-white">
              {isStudent ? "Student" : "Company"}<br /><span className="text-cyan-300">Registration</span>
            </h1>
          </div>
          <span className="mb-4 mt-4 block h-1 w-14 rounded-pill bg-cyan-300" aria-hidden="true" />
          <p className="m-0 max-w-sm text-on-dark">
            {isStudent
              ? "Create your student account to explore OJT opportunities, apply, maintain your diary and get evaluated."
              : "Register your organization to post OJT opportunities, manage applications and collaborate with our students."}
          </p>
          <ul className="m-0 mt-6 grid list-none gap-3 p-0">
            {points.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3 text-sm font-semibold">
                <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white/10 ring-1 ring-white/25"><Icon size={20} aria-hidden="true" /></span>
                {label}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-6 min-h-[150px] flex-1">
          <img
            src={campus}
            alt="Abeda Inamdar Senior College building"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: "100% 50%", WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 18%)", maskImage: "linear-gradient(to bottom, transparent 0%, #000 18%)" }}
          />
        </div>
      </aside>

      {/* Right: registration card */}
      <main className="relative flex flex-1 items-center justify-center bg-page px-5 py-16 lg:-ml-10 lg:rounded-l-[3rem] lg:border-l-[6px] lg:border-cyan-400/70">
        <Link to={PATHS.PUBLIC.HOME} className="btn btn-sm btn-secondary absolute right-5 top-5 no-underline hover:no-underline"><Home size={16} aria-hidden="true" />Back to Home</Link>
        <div className="w-full max-w-3xl rounded-[2rem] border border-line bg-surface p-6 shadow-card sm:p-9">
          <div className="mb-5 flex flex-col items-center text-center">
            <div className="flex items-center gap-3"><LogoMark size={44} /><p className="m-0 text-2xl font-extrabold text-heading">{PORTAL_NAME}</p></div>
            <h2 className="mb-1 mt-3 text-2xl">{isStudent ? "Student Registration" : "Company Registration"}</h2>
            <p className="m-0 text-sm text-body">{isStudent ? "Register as a student to start your OJT journey." : "Register your company to collaborate with AISC students for OJT."}</p>
            <div className="mt-3 inline-flex rounded-pill border border-line p-1 text-sm" role="group" aria-label="Register as">
              {[[ROLES.STUDENT, "Student"], [ROLES.COMPANY, "Company"]].map(([r, label]) => (
                <button key={r} type="button" onClick={() => switchRole(r)} aria-pressed={role === r} className={`rounded-pill px-4 py-1 font-semibold ${role === r ? "bg-brand-500 text-white" : "text-body hover:text-heading"}`}>{label}</button>
              ))}
            </div>
          </div>

          <form onSubmit={submit} noValidate>
            <Stepper steps={steps} step={step} />
            <Notice type="error">{error}</Notice>

            <section className="rounded-lg border border-line">
              <header className="flex items-center justify-between gap-3 rounded-t-lg bg-tint-blue-bg px-4 py-3">
                <h3 className="m-0 flex items-center gap-2 text-lg"><HeadIcon size={22} aria-hidden="true" />{steps[step]}</h3>
                <span className="text-sm font-semibold text-heading">Step {step + 1} of 4</span>
              </header>
              <div className="p-4">{isStudent ? studentStep() : companyStep()}</div>
            </section>

            <div className="mt-5 flex items-center justify-between gap-3">
              {step > 0
                ? <Button type="button" variant="secondary" icon={ArrowLeft} onClick={back}>Back</Button>
                : <span />}
              {!last
                ? <Button type="button" onClick={next}>Next <ArrowRight size={18} aria-hidden="true" /></Button>
                : <Button type="submit" icon={UserPlus} loading={busy}>Register</Button>}
            </div>
          </form>
          <p className="mb-0 mt-5 text-center text-sm text-body">Already registered? <Link className="text-link" to={PATHS.AUTH.LOGIN}>Login</Link></p>
        </div>
      </main>
    </div>
  );
}
