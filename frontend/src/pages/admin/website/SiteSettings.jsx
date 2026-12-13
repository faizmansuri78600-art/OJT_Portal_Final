import { useEffect, useState } from "react";
import usePublicContent from "../../../hooks/usePublicContent.js";
import { getSiteSettings, updateSiteSettings, listMedia } from "../../../services/websiteService.js";
import { errorMessage } from "../../../utils/apiError.js";
import { formatTimestampIST } from "../../../utils/formatDate.js";
import Loader from "../../../components/common/Loader.jsx";
import ErrorState from "../../../components/common/ErrorState.jsx";
import Notice from "../../../components/common/Notice.jsx";
import MediaPicker from "../../../components/common/MediaPicker.jsx";

// OWNER: Faizan
// Route: /admin/website/site   W2, W3: college name, tagline, logo, address, phone, email, map link, social links, footer text.
const TEXT_FIELDS = [
  ["collegeName", "College name", 150], ["tagline", "Tagline", 200], ["address", "Address", 300],
  ["phone", "Phone", 30], ["email", "Email", 120], ["mapUrl", "Map link (https://...)", 300], ["footerText", "Footer text", 300],
];
const SOCIAL = ["facebook", "instagram", "linkedin", "youtube"];

const toForm = (s) => ({
  collegeName: s.collegeName || "", tagline: s.tagline || "", address: s.address || "", phone: s.phone || "",
  email: s.email || "", mapUrl: s.mapUrl || "", footerText: s.footerText || "", logoMediaId: s.logoMediaId || null,
  socialLinks: Object.fromEntries(SOCIAL.map((k) => [k, (s.socialLinks && s.socialLinks[k]) || ""])),
});

export default function SiteSettings() {
  const { data, loading, error, reload } = usePublicContent(() => getSiteSettings(), []);
  const { data: media } = usePublicContent(() => listMedia(), []);
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => { if (data) { setForm(toForm(data)); setSaved(data); } }, [data]);

  if (loading || (data && !form)) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const mediaById = media ? Object.fromEntries(media.map((m) => [m._id, m])) : {};
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    if (!form.collegeName.trim()) { setMessage({ type: "error", text: "College name is required." }); return; }
    setSaving(true);
    try {
      const after = await updateSiteSettings({ ...form, collegeName: form.collegeName.trim() });
      setSaved(after);
      setForm(toForm(after));
      setMessage({ type: "success", text: "Site settings saved. The public navbar and footer will update within a minute." });
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="stack" onSubmit={save} noValidate style={{ maxWidth: 720 }}>
      <h1>Site settings</h1>
      <p className="muted">Shown in the navbar and footer of every public page. Last saved: {formatTimestampIST(saved && saved.updatedAt)}.</p>
      <Notice type={message.type || "info"}>{message.text}</Notice>

      {TEXT_FIELDS.map(([id, label, max]) => (
        <div className="field" key={id}>
          <label htmlFor={`s-${id}`}>{label}</label>
          <input id={`s-${id}`} value={form[id]} maxLength={max} onChange={set(id)} />
        </div>
      ))}

      <MediaPicker label="Logo" value={form.logoMediaId} mediaById={mediaById} onChange={(id) => setForm((f) => ({ ...f, logoMediaId: id }))} />

      <fieldset className="card">
        <legend>Social links (leave empty to hide)</legend>
        {SOCIAL.map((k) => (
          <div className="field" key={k}>
            <label htmlFor={`s-${k}`}>{k[0].toUpperCase() + k.slice(1)}</label>
            <input id={`s-${k}`} value={form.socialLinks[k]} maxLength={300} placeholder="https://..."
              onChange={(e) => setForm((f) => ({ ...f, socialLinks: { ...f.socialLinks, [k]: e.target.value } }))} />
          </div>
        ))}
      </fieldset>

      <div><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button></div>
    </form>
  );
}
