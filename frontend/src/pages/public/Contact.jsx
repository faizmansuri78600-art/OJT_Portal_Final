import { useState } from "react";
import usePublicContent from "../../hooks/usePublicContent.js";
import { getPage, getSite, sendContact } from "../../services/publicService.js";
import { errorMessage } from "../../utils/apiError.js";
import Loader from "../../components/common/Loader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import Notice from "../../components/common/Notice.jsx";
import PageSections from "../../components/common/PageSections.jsx";

// OWNER: Junaid
// Route: /contact   Text from the API (P2) and the contact form (P8): R24 limits, hidden honeypot field, no automatic email (W4).
const EMPTY = { name: "", email: "", phone: "", subject: "", message: "", website: "" };

export function validateContact(f) {
  const e = {};
  const name = f.name.trim(), subject = f.subject.trim(), message = f.message.trim();
  if (name.length < 2 || name.length > 80) e.name = "Enter your name (2 to 80 characters).";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
  if (f.phone.trim() && !/^\d{7,15}$/.test(f.phone.trim())) e.phone = "Phone must be 7 to 15 digits (or leave it empty).";
  if (subject.length < 3 || subject.length > 120) e.subject = "Subject must be 3 to 120 characters.";
  if (message.length < 10 || message.length > 2000) e.message = "Message must be 10 to 2000 characters.";
  return e;
}

function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setServerError("");
    const found = validateContact(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSending(true);
    try {
      await sendContact({
        name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || undefined,
        subject: form.subject.trim(), message: form.message.trim(), website: form.website,
      });
      setDone(true);
      setForm(EMPTY);
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="stack">
        <Notice type="success">Thank you. Your message has been sent and the OJT team will reply.</Notice>
        <button type="button" className="btn" onClick={() => setDone(false)}>Send another message</button>
      </div>
    );
  }

  const field = (id, label, props = {}) => (
    <div className="field">
      <label htmlFor={`c-${id}`}>{label}</label>
      {props.multiline
        ? <textarea id={`c-${id}`} value={form[id]} onChange={set(id)} maxLength={2000} aria-invalid={Boolean(errors[id])} />
        : <input id={`c-${id}`} type={props.type || "text"} value={form[id]} onChange={set(id)} maxLength={props.max} aria-invalid={Boolean(errors[id])} />}
      {errors[id] && <span className="field-error">{errors[id]}</span>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate>
      <Notice type="error">{serverError}</Notice>
      {field("name", "Your name", { max: 80 })}
      {field("email", "Email", { type: "email", max: 120 })}
      {field("phone", "Phone (optional)", { type: "tel", max: 15 })}
      {field("subject", "Subject", { max: 120 })}
      {field("message", "Message", { multiline: true })}
      {/* Honeypot (WM3): hidden from people, bots fill it. */}
      <div className="visually-hidden-field" aria-hidden="true">
        <label htmlFor="c-website">Leave this field empty</label>
        <input id="c-website" type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
      </div>
      <button type="submit" className="btn btn-primary" disabled={sending}>{sending ? "Sending..." : "Send message"}</button>
    </form>
  );
}

function SiteInfo() {
  const { data } = usePublicContent(() => getSite(), []);
  if (!data) return null;
  return (
    <div className="card stack">
      <strong>{data.collegeName}</strong>
      {data.address && <div>{data.address}</div>}
      {data.phone && <div>{data.phone}</div>}
      {data.email && <div><a href={`mailto:${data.email}`}>{data.email}</a></div>}
      {data.mapUrl && <div><a href={data.mapUrl} target="_blank" rel="noopener noreferrer">View on map</a></div>}
    </div>
  );
}

export default function Contact() {
  const { data, loading, error, reload } = usePublicContent(() => getPage("contact"), []);
  return (
    <div className="stack">
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && <PageSections sections={data.sections} />}
      <div className="auto-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", alignItems: "start" }}>
        <section className="card"><h2 style={{ marginTop: 0 }}>Send us a message</h2><ContactForm /></section>
        <SiteInfo />
      </div>
    </div>
  );
}
