import { useEffect, useState } from "react";
import { Landmark, Tag, Image as ImageIcon, MapPin, Phone, Mail, FileText, Share2, ThumbsUp, Camera, Briefcase, Play, Info, Save, UploadCloud } from "lucide-react";
import { Button, Card, DataState, Input, Textarea, PageHeader, useToast } from "../../../components/common";
import useFetch from "../../../hooks/useFetch.js";
import { getErrorMessage, assetUrl } from "../../../services/api.js";
import { getSiteSettings, updateSiteSettings, listMedia, uploadMedia } from "../../../services/websiteService.js";
import { asItems, idOf } from "../../../utils/data.js";

const FIELDS = ["collegeName", "tagline", "address", "phone", "email", "mapUrl", "footerText"];
const SOCIAL = [["facebook", "Facebook", ThumbsUp], ["instagram", "Instagram", Camera], ["linkedin", "LinkedIn", Briefcase], ["youtube", "YouTube", Play]];
const MAX = 2 * 1024 * 1024; // backend limit

const toForm = (s) => ({
  ...Object.fromEntries(FIELDS.map((k) => [k, s?.[k] || ""])),
  logoMediaId: s?.logoMediaId || null,
  socialLinks: Object.fromEntries(SOCIAL.map(([k]) => [k, s?.socialLinks?.[k] || ""])),
});

function Row({ icon: Icon, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-1 inline-flex rounded-lg bg-surface-alt p-3 text-link"><Icon size={22} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export default function SiteSettings() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useFetch(() => getSiteSettings(), []);
  const media = useFetch(() => listMedia(), []);
  const [form, setForm] = useState(toForm());
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  useEffect(() => { if (data) setForm(toForm(data)); }, [data]);

  const logo = asItems(media.data).find((m) => idOf(m) === form.logoMediaId);
  const props = (key, label, max) => ({
    label, required: true, maxLength: max, value: form[key],
    error: tried && !form[key].trim() ? `${label} is required` : "",
    onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const upload = async (file) => {
    if (!file || uploading) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > MAX) return toast.error("Use a JPG, PNG or WEBP image up to 2 MB.");
    const body = new FormData();
    body.append("file", file);
    body.append("altText", "College logo");
    setUploading(true);
    try {
      const saved = await uploadMedia(body);
      await media.reload();
      setForm((f) => ({ ...f, logoMediaId: idOf(saved) }));
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setUploading(false); }
  };

  const save = async () => {
    setTried(true);
    if (FIELDS.some((k) => !form[k].trim()) || !form.logoMediaId) return toast.error("Fill in all required fields.");
    setSaving(true);
    try {
      setData(await updateSiteSettings(form));
      toast.success("Settings saved");
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Site Settings" subtitle="Manage the portal’s public information, branding, and footer content." />
      <DataState loading={loading} error={error} onRetry={reload} empty={!data}>
        <Card>
          <p className="mb-4 flex items-center gap-3 rounded-lg bg-surface-alt p-3 text-sm text-body">
            <Info size={18} /> These settings are shown on the public website (navbar and footer).
          </p>
          <div className="grid gap-x-8 lg:grid-cols-2">
            <div>
              <Row icon={Landmark}><Input {...props("collegeName", "College Name", 150)} placeholder="Enter college name" /></Row>
              <Row icon={Tag}><Input {...props("tagline", "Tagline", 200)} placeholder="Enter tagline (e.g., Official OJT Portal)" /></Row>
              <Row icon={ImageIcon}>
                <p className="label">Logo <span className="text-danger-text">*</span></p>
                <div className="mb-4 grid grid-cols-[2fr_1fr] gap-2">
                  <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-line p-2 text-center text-sm text-heading focus-within:ring-2"
                    onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}>
                    <UploadCloud size={24} className="text-link" />
                    {uploading ? "Uploading..." : "Choose Image or Drag & Drop"}
                    <span className="text-muted">JPG, PNG, WEBP (Max 2 MB)</span>
                    <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" disabled={uploading}
                      onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} />
                  </label>
                  <div className="flex items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-alt">
                    {logo ? <img src={assetUrl(logo.url)} alt={logo.altText || "Logo"} className="h-28 w-full object-contain" /> : <ImageIcon size={40} className="text-muted" />}
                  </div>
                </div>
                {tried && !form.logoMediaId && <p className="error-text" role="alert">Logo is required</p>}
              </Row>
              <Row icon={MapPin}><Textarea {...props("address", "Address", 300)} placeholder="Enter college address" /></Row>
            </div>
            <div className="lg:border-l lg:border-line lg:pl-8">
              <Row icon={Phone}><Input {...props("phone", "Phone", 30)} type="tel" placeholder="Enter phone number" /></Row>
              <Row icon={Mail}><Input {...props("email", "Email", 120)} type="email" placeholder="Enter email address" /></Row>
              <Row icon={MapPin}><Input {...props("mapUrl", "Map Link", 300)} type="url" placeholder="Enter Google Maps link (https://...)" /></Row>
              <h2 className="mb-3 flex items-center gap-2 rounded-lg bg-surface-alt p-3 text-lg font-bold text-heading"><Share2 size={20} className="text-link" /> Social Links</h2>
              {SOCIAL.map(([key, label, Icon]) => (
                <div key={key} className="mb-2 grid items-center gap-2 sm:grid-cols-[8rem_1fr]">
                  <label htmlFor={key} className="flex items-center gap-2 text-sm font-semibold text-heading"><Icon size={18} className="text-link" /> {label}</label>
                  <input id={key} type="url" className="input" maxLength={300} placeholder={`Enter ${label} link`} value={form.socialLinks[key]}
                    onChange={(e) => setForm((f) => ({ ...f, socialLinks: { ...f.socialLinks, [key]: e.target.value } }))} />
                </div>
              ))}
            </div>
          </div>
          <Row icon={FileText}><Textarea {...props("footerText", "Footer Text", 300)} placeholder="Enter footer text (e.g., Copyright Year College Name. All rights reserved.)" /></Row>
          <div className="flex justify-end"><Button icon={Save} loading={saving} disabled={uploading} onClick={save}>Save Settings</Button></div>
        </Card>
      </DataState>
    </>
  );
}
