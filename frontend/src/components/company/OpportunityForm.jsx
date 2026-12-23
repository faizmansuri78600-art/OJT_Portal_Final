import { useState } from "react";
import { X } from "lucide-react";
import { Button, Card, Field, Input, Select, Textarea } from "../common";
import { todayIST } from "../../utils/formatDate.js";

// OWNER: Hafsa. ONE form for PostOpportunity and EditOpportunity.
//
// Props
//   mode         "create" | "edit"
//   initial      form values (see opportunityToValues) or undefined for an empty form
//   seatsFilled  edit only: seats can never go below this number
//   saving       null | "draft" | "publish" | "save"   (which button shows the spinner)
//   serverErrors { fieldName: message } from the API, shown under the field
//   onSubmit(body, intent)   intent: "draft" | "publish" | "save".  In edit mode `body` holds ONLY the changed fields
//   onCancel()
//
// Field names follow validators/opportunity.validator.js: title, description, skillsRequired (array), mode
// (onsite|remote|hybrid), location, duration, isPaid, seats, lastDate (YYYY-MM-DD). status is never edited here.

const EMPTY = { title: "", description: "", skills: [], mode: "", location: "", duration: "", paid: "unpaid", seats: "", lastDate: "" };
const MODE_OPTIONS = [{ value: "onsite", label: "Onsite" }, { value: "remote", label: "Remote" }, { value: "hybrid", label: "Hybrid" }];
const PAY_OPTIONS = [{ value: "unpaid", label: "Unpaid" }, { value: "paid", label: "Paid" }];

// Opportunity returned by studentService.getOpportunity(id) -> form values.
// eslint-disable-next-line react-refresh/only-export-components
export function opportunityToValues(opp) {
  if (!opp) return EMPTY;
  return {
    title: opp.title || "",
    description: opp.description || "",
    skills: Array.isArray(opp.skills) ? opp.skills : [],
    mode: opp.mode || "",
    location: opp.location || "",
    duration: opp.duration == null ? "" : String(opp.duration),
    paid: opp.isPaid ? "paid" : "unpaid",
    seats: opp.seats == null ? "" : String(opp.seats),
    lastDate: opp.lastDate || "",
  };
}

// Form values -> API body. Optional text fields that are empty are left out (the validator rejects "").
function toBody(v) {
  const body = {
    title: v.title.trim(),
    description: v.description.trim(),
    skillsRequired: v.skills,
    isPaid: v.paid === "paid",
    seats: Number(v.seats),
    lastDate: v.lastDate,
  };
  if (v.mode) body.mode = v.mode;
  if (v.location.trim()) body.location = v.location.trim();
  if (v.duration.trim()) body.duration = v.duration.trim();
  return body;
}

const sameValue = (a, b) => (Array.isArray(a) || Array.isArray(b) ? JSON.stringify(a ?? []) === JSON.stringify(b ?? []) : a === b);

export default function OpportunityForm({ mode = "create", initial, seatsFilled = 0, saving = null, serverErrors = {}, onSubmit, onCancel }) {
  const isEdit = mode === "edit";
  const start = initial || EMPTY;
  const [values, setValues] = useState(start);
  const [skillInput, setSkillInput] = useState("");
  const [clientErrors, setClientErrors] = useState({});
  const busy = Boolean(saving);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const errors = { ...serverErrors, ...clientErrors };
  const err = (key) => errors[key];

  const addSkills = (raw) => {
    const parts = String(raw).split(",").map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    setValues((v) => {
      const next = [...v.skills];
      parts.forEach((p) => { if (p.length <= 50 && next.length < 20 && !next.some((s) => s.toLowerCase() === p.toLowerCase())) next.push(p); });
      return { ...v, skills: next };
    });
    setSkillInput("");
  };
  const onSkillKey = (e) => {
    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSkills(skillInput); }
    else if (e.key === "Backspace" && !skillInput && values.skills.length) setValues((v) => ({ ...v, skills: v.skills.slice(0, -1) }));
  };
  const removeSkill = (skill) => setValues((v) => ({ ...v, skills: v.skills.filter((s) => s !== skill) }));

  const validate = () => {
    const e = {};
    const title = values.title.trim();
    if (title.length < 3 || title.length > 120) e.title = "Title must be 3 to 120 characters.";
    const description = values.description.trim();
    if (description.length < 10 || description.length > 3000) e.description = "Description must be 10 to 3000 characters.";
    if (values.location.trim().length > 120) e.location = "Location can be at most 120 characters.";
    if (values.duration.trim().length > 50) e.duration = "Duration can be at most 50 characters.";
    const seats = Number(values.seats);
    if (!values.seats || !Number.isInteger(seats) || seats < 1 || seats > 500) e.seats = "Seats must be a whole number from 1 to 500.";
    else if (isEdit && seats < seatsFilled) e.seats = `Seats cannot be below the seats already filled (${seatsFilled}).`;
    if (!values.lastDate) e.lastDate = "Choose the last date to apply.";
    else if (values.lastDate < todayIST() && (!isEdit || values.lastDate !== start.lastDate)) e.lastDate = "Last date cannot be in the past.";
    setClientErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (intent) => {
    if (busy || !validate()) return;
    let body = toBody(values);
    if (isEdit) {
      // Send only what changed: an unchanged lastDate that has already passed must not be re-validated by the server.
      const before = toBody(start);
      body = Object.fromEntries(Object.entries(body).filter(([key, val]) => !sameValue(val, before[key])));
    }
    onSubmit(body, intent);
  };

  return (
    <Card>
      <div className="grid gap-x-5 md:grid-cols-2">
        <Input fieldClassName="md:col-span-2" label="Title" required value={values.title} onChange={set("title")} error={err("title")} maxLength={120} placeholder="e.g. Frontend Development Intern" />
        <Textarea fieldClassName="md:col-span-2" label="Description" required rows={5} value={values.description} onChange={set("description")} error={err("description")} maxLength={3000} hint="What the student will work on, tools used and expectations." />

        <Field className="md:col-span-2" label="Skills required" htmlFor="skill-input" error={err("skillsRequired") || err("skills")} hint="Type a skill and press Enter or comma.">
          <div className="input flex min-h-control flex-wrap items-center gap-2 py-2">
            {values.skills.map((skill) => (
              <span key={skill} className="inline-flex items-center gap-1 rounded-pill bg-tint-blue-chip px-3 py-1 text-caption text-tint-blue-icon">
                {skill}
                <button type="button" aria-label={`Remove ${skill}`} onClick={() => removeSkill(skill)} className="grid place-items-center text-tint-blue-icon"><X size={14} aria-hidden="true" /></button>
              </span>
            ))}
            <input id="skill-input" value={skillInput} onChange={(e) => setSkillInput(e.target.value)} onKeyDown={onSkillKey} onBlur={() => addSkills(skillInput)}
              className="min-w-[140px] flex-1 border-0 bg-transparent p-0 text-body outline-none" placeholder={values.skills.length ? "" : "React, Node.js, MongoDB"} />
          </div>
        </Field>

        <Select label="Mode" value={values.mode} onChange={set("mode")} options={MODE_OPTIONS} placeholder="Select mode" error={err("mode")} />
        <Input label="Location" value={values.location} onChange={set("location")} error={err("location")} maxLength={120} placeholder="City or 'Remote'" />
        <Input label="Duration" value={values.duration} onChange={set("duration")} error={err("duration")} maxLength={50} placeholder="e.g. 8 weeks" />
        <Select label="Paid or unpaid" value={values.paid} onChange={set("paid")} options={PAY_OPTIONS} error={err("isPaid")} />
        <Input label="Seats" required type="number" min={isEdit ? Math.max(1, seatsFilled) : 1} max={500} step={1} value={values.seats} onChange={set("seats")} error={err("seats")}
          hint={isEdit ? `Seats already filled: ${seatsFilled}. You cannot go below this number.` : undefined} />
        <Input label="Last date to apply" required type="date" min={todayIST()} value={values.lastDate} onChange={set("lastDate")} error={err("lastDate")} />
      </div>

      <div className="mt-2 flex flex-wrap justify-end gap-3 border-t border-line pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>
        {isEdit ? (
          <Button loading={saving === "save"} disabled={busy} onClick={() => submit("save")}>Save changes</Button>
        ) : (
          <>
            <Button variant="secondary" loading={saving === "draft"} disabled={busy} onClick={() => submit("draft")}>Save as Draft</Button>
            <Button loading={saving === "publish"} disabled={busy} onClick={() => submit("publish")}>Publish</Button>
          </>
        )}
      </div>
    </Card>
  );
}
