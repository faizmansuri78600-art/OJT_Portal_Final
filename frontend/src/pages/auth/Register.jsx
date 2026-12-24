// 4-step registration (Student + Company). Field names match backend/src/validators/auth.validator.js.
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import * as authService from "../../services/authService.js";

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
      ["industry", "Industry", "select", ["IT / Software", "Finance", "Manufacturing", "Education", "Healthcare", "Retail", "Media", "Other"]],
      ["website", "Company Website"],
      ["companySize", "Company Size", "select", ["1-10 employees", "11-50 employees", "51-200 employees", "201-500 employees", "500+ employees"]],
      ["registrationNumber", "Registration Number (optional)"], ["description", "About the Company", "textarea"]],
    [["name", "Contact Person Name"], ["designation", "Designation (optional)"], ["email", "Official Email", "email"], ["phone", "Mobile Number", "tel"],
      ["street", "Street Address (optional)"], ["city", "City"], ["state", "State"], ["zipCode", "ZIP Code (optional)"]],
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

const INPUT = "w-full rounded-lg border bg-surface px-3 py-2.5 text-body outline-none focus:border-primary";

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

  const errorText = (name) => errors[name] && <p className="m-0 mt-1 text-xs text-red-600">{errors[name]}</p>;
  const cls = (name) => `${INPUT} ${errors[name] ? "border-red-500" : "border-line"}`;

  const field = ([name, label, type = "text", options]) => (
    <div key={name} className={type === "textarea" ? "sm:col-span-2" : ""}>
      {type === "radio" ? (
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-1.5 p-0 text-sm font-semibold text-heading">{label}</legend>
          <div className="flex gap-5 py-2">
            {options.map((o) => (
              <label key={o} className="flex items-center gap-2 text-sm text-body">
                <input type="radio" name={name} checked={data[name] === o} onChange={() => set(name, o)} />{o}
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <>
          <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-heading">{label}</label>
          {type === "select" ? (
            <select id={name} className={cls(name)} value={data[name] || ""} onChange={(e) => set(name, e.target.value)}>
              <option value="">Select</option>
              {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : type === "textarea" ? (
            <textarea id={name} rows={3} className={cls(name)} value={data[name] || ""} onChange={(e) => set(name, e.target.value)} />
          ) : (
            <input id={name} type={type} className={cls(name)} value={data[name] || ""} onChange={(e) => set(name, e.target.value)} />
          )}
        </>
      )}
      {errorText(name)}
    </div>
  );

  if (done) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-4 py-12">
        <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-heading">Check your email</h1>
          <p className="text-sm text-muted">Open the verification link sent to {data.email}. The link is valid for 24 hours.</p>
          {message && <p role="status" className="text-sm text-body">{message}</p>}
          <button type="button" onClick={resend} className="mb-4 text-sm font-semibold text-link underline">Resend verification email</button>
          <div><Link to="/login" className="btn btn-primary no-underline">Go to Login</Link></div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-page px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-6 text-center">
          <Link to="/" className="text-sm font-bold tracking-widest text-primary">AISC OJT PORTAL</Link>
          <h1 className="mt-3 text-3xl font-bold text-heading">{role === "student" ? "Student Registration" : "Company Registration"}</h1>
          <div className="flex justify-center gap-2">
            {[["student", "Student"], ["company", "Company"]].map(([key, label]) => (
              <button key={key} type="button" aria-pressed={role === key} onClick={() => switchRole(key)}
                className={`btn ${role === key ? "btn-primary" : "btn-outline"}`}>{label}</button>
            ))}
          </div>
        </header>

        <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-8">
          <p className="m-0 text-caption font-bold text-link">Step {step + 1} of 4</p>
          <h2 className="mb-5 mt-1 text-xl font-bold text-heading">{STEPS[role][step]}</h2>

          <form noValidate onSubmit={(e) => { e.preventDefault(); if (step < 3) next(); else submit(); }}>
            {step < 2 && <div className="grid gap-4 sm:grid-cols-2">{FIELDS[role][step].map(field)}</div>}

            {step === 1 && role === "company" && (
              <div className="mt-4">
                <label htmlFor="proof" className="mb-1.5 block text-sm font-semibold text-heading">Company Proof (optional, PDF/JPG/PNG, 5 MB)</label>
                <input id="proof" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pickFile} />
                {file && <p className="m-0 mt-1 text-xs text-muted">Selected: {file.name}</p>}
                {errorText("proof")}
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {[["password", "Password"], ["confirmPassword", "Confirm Password"]].map(([name, label]) => (
                  <div key={name}>
                    <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-heading">{label}</label>
                    <input id={name} type={show ? "text" : "password"} autoComplete="new-password" className={cls(name)}
                      value={data[name] || ""} onChange={(e) => set(name, e.target.value)} />
                    {errorText(name)}
                  </div>
                ))}
                <label className="flex items-center gap-2 text-sm text-body"><input type="checkbox" checked={show} onChange={() => setShow(!show)} />Show characters</label>
              </div>
            )}

            {step === 3 && (
              <dl className="m-0 grid gap-3 sm:grid-cols-2">
                {FIELDS[role].flat().filter(([name]) => values()[name]).map(([name, label]) => (
                  <div key={name}>
                    <dt className="text-caption text-muted">{label}</dt>
                    <dd className="m-0 break-words text-sm font-semibold text-heading">{values()[name]}</dd>
                  </div>
                ))}
              </dl>
            )}

            {message && <p role="alert" className="mt-4 text-sm text-red-600">{message}</p>}

            <div className="mt-6 flex justify-between gap-3">
              {step > 0 ? <button type="button" className="btn btn-outline" onClick={() => { setStep(step - 1); setErrors({}); setMessage(""); }}>Back</button> : <span />}
              {step < 3
                ? <button key="next" type="button" className="btn btn-primary" onClick={next}>Next</button>
                : <button key="register" type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Registering..." : "Register"}</button>}
            </div>
          </form>

          <p className="mb-0 mt-6 text-center text-sm text-muted">Already have an account? <Link to="/login" className="font-bold text-link">Sign In</Link></p>
        </section>
      </div>
    </main>
  );
}
