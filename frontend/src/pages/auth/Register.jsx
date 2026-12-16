import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { ROLES } from "../../constants/roles.js";
import { getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";
import { Button, Card, Input, Textarea, Field, Tabs } from "../../components/common";
import Notice from "../../components/common/Notice.jsx";

// OWNER: Junaid
// Route: /register   POST /auth/register. Student = JSON. Company = FormData (+ optional proof file, field "proof").
// The backend rejects empty strings for optional company fields, so empty values are never sent.
const EMPTY = { name: "", email: "", password: "", confirm: "", rollNumber: "", department: "", companyName: "", designation: "", street: "", city: "", state: "", zipCode: "", website: "", description: "" };
const COMPANY_OPTIONAL = ["designation", "street", "city", "state", "zipCode", "website", "description"];

export default function Register() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get("role") === "company" ? ROLES.COMPANY : ROLES.STUDENT); // /register?role=company from the Home buttons
  const [form, setForm] = useState(EMPTY);
  const [proof, setProof] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  const isStudent = role === ROLES.STUDENT;
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email.";
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) e.password = "At least 8 characters with a letter and a number.";
    if (form.confirm !== form.password) e.confirm = "Passwords do not match.";
    if (isStudent) {
      if (!/^[A-Za-z0-9\-/]{3,30}$/.test(form.rollNumber.trim())) e.rollNumber = "Enter your roll number (3 to 30 letters, digits, - or /).";
      if (form.department.trim().length < 2) e.department = "Enter your department.";
    } else if (form.companyName.trim().length < 2) e.companyName = "Enter the company name.";
    if (!isStudent && form.website.trim() && !/^https?:\/\//i.test(form.website.trim())) e.website = "Start with http:// or https://";
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setError("");
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    const base = { role, name: form.name.trim(), email: form.email.trim(), password: form.password };
    let payload;
    if (isStudent) {
      payload = { ...base, rollNumber: form.rollNumber.trim(), department: form.department.trim() };
    } else {
      payload = new FormData();
      Object.entries({ ...base, companyName: form.companyName.trim() }).forEach(([k, v]) => payload.append(k, v));
      COMPANY_OPTIONAL.forEach((k) => { if (form[k].trim()) payload.append(k, form[k].trim()); });
      if (proof) payload.append("proof", proof);
    }
    setBusy(true);
    try {
      await authService.register(payload);
      setDone(base.email);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Card>
        <h1 className="mt-0">Check your email</h1>
        <p className="text-body">We sent a verification link to <strong>{done}</strong>. Open it within 24 hours to activate your account.{!isStudent && " After that, the college coordinator must approve your company before you can post opportunities."}</p>
        <Link className="text-link" to={PATHS.AUTH.LOGIN}>Back to login</Link>
      </Card>
    );
  }

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <h1 className="mb-4 mt-0">Create an account</h1>
        <Tabs tabs={[{ key: ROLES.STUDENT, label: "Student" }, { key: ROLES.COMPANY, label: "Company" }]} active={role} onChange={(k) => { setRole(k); setErrors({}); setError(""); }} />
        <Notice type="error">{error}</Notice>
        <Input label={isStudent ? "Full name" : "Your name"} value={form.name} onChange={set("name")} error={errors.name} required />
        <Input label="Email" type="email" autoComplete="username" value={form.email} onChange={set("email")} error={errors.email} required />
        {isStudent ? (
          <>
            <Input label="Roll number" value={form.rollNumber} onChange={set("rollNumber")} error={errors.rollNumber} required />
            <Input label="Department" value={form.department} onChange={set("department")} error={errors.department} required />
          </>
        ) : (
          <>
            <Input label="Company name" value={form.companyName} onChange={set("companyName")} error={errors.companyName} required />
            <Input label="Your designation" value={form.designation} onChange={set("designation")} />
            <Input label="City" value={form.city} onChange={set("city")} />
            <Input label="State" value={form.state} onChange={set("state")} />
            <Input label="Street" value={form.street} onChange={set("street")} />
            <Input label="PIN / ZIP code" value={form.zipCode} onChange={set("zipCode")} />
            <Input label="Website" value={form.website} onChange={set("website")} error={errors.website} hint="https://example.com" />
            <Textarea label="About the company" rows={3} value={form.description} onChange={set("description")} />
            <Field label="Proof document" htmlFor="reg-proof" hint="PDF, JPG or PNG, max 5 MB (optional)">
              <input id="reg-proof" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setProof(e.target.files?.[0] || null)} className="input" />
            </Field>
          </>
        )}
        <Input label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} error={errors.password} required />
        <Input label="Confirm password" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} error={errors.confirm} required />
        <Button type="submit" icon={UserPlus} loading={busy} className="w-full">Register</Button>
        <p className="mb-0 mt-4 text-sm text-body">Already registered? <Link className="text-link" to={PATHS.AUTH.LOGIN}>Login</Link></p>
      </form>
    </Card>
  );
}
