import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CertificateFormat, ProofUpload } from "../../components/company/CompanyDocuments.jsx";
import { Building2, Eye, FileText, Link2, Lock, Save, Upload } from "lucide-react";
import { AlertBanner, Button, Card, Field, IconButton, Input, PageHeader, StatusBadge, Textarea, useToast } from "../../components/common";
import { useCompany } from "../../components/company/CompanyGate.jsx";
import { fieldErrorsFromApi, openCompanyFile, splitStoredPath, useStoredImage } from "../../components/company/companyHelpers.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { cn } from "../../utils/cn.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/profile | Reference: profile.jpeg
//
// DATA (all from the real API, nothing static)
//   Load : GET /companies/me  -> { company, coordinator }   (read once by CompanyGate, shared through useCompany())
//          company: companyName, street, city, state, zipCode, website, description, logoUrl, proofUrl,
//                   approvalStatus, rejectReason, approvedOn
//   Save : PUT /companies/me  (FormData: the 7 text fields + optional file field "logo", JPG/PNG up to 2 MB)
//          companyService.updateMyCompany(formData)
//   Files: logo and proof are private: opened through the token (fileService), never with a plain link.
// NEVER sent: approvalStatus, isVerified, verifiedByCoordinatorId. Only Approved or Rejected companies can save (else 403).
// A Rejected company becomes Pending after saving: the gate is refreshed and the page goes to /company/pending.
//
// Not shown because the API does not return it: proof file size and upload date (the mockup shows them).

const LABELS = { companyName: "Company name", street: "Street", city: "City", state: "State", zipCode: "ZIP code", website: "Website", description: "Description" };
const MAX_LOGO = 2 * 1024 * 1024;

// Status pill at the top right. Classes are the same semantic tone classes AlertBanner uses.
const STATUS_VIEW = {
  Approved: { box: "border-success-dot/30 bg-success-bg text-success-text", text: "Your company profile is verified." },
  Pending: { box: "border-warning-dot/30 bg-warning-bg text-warning-text", text: "Your company profile is waiting for approval." },
  Rejected: { box: "border-danger-dot/30 bg-danger-bg text-danger-text", text: "Your company profile was rejected." },
  Suspended: { box: "border-danger-dot/30 bg-danger-bg text-danger-text", text: "Your company is suspended." },
};

function toValues(company) {
  return {
    companyName: company?.companyName || "", street: company?.street || "", city: company?.city || "", state: company?.state || "",
    zipCode: company?.zipCode || "", website: company?.website || "", description: company?.description || "",
  };
}

function ProfileForm({ company, status, refresh }) {
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);
  const [values, setValues] = useState(() => toValues(company));
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const storedLogo = useStoredImage(company?.logoUrl);
  const editable = status === "Approved" || status === "Rejected";
  const approved = status === "Approved";
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const pickLogo = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(jpe?g|png)$/i.test(file.name)) return setErrors((x) => ({ ...x, logo: "Logo must be a JPG or PNG image." }));
    if (file.size > MAX_LOGO) return setErrors((x) => ({ ...x, logo: "Logo must be 2 MB or smaller." }));
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setErrors((x) => ({ ...x, logo: undefined }));
  };

  const validate = () => {
    const e = {};
    const name = values.companyName.trim();
    if (name.length < 2 || name.length > 120) e.companyName = "Company name must be 2 to 120 characters.";
    if (values.zipCode.trim() && !/^[0-9A-Za-z -]{3,10}$/.test(values.zipCode.trim())) e.zipCode = "Enter a valid ZIP code (3 to 10 characters).";
    if (values.website.trim() && !/^https?:\/\/\S+\.\S+$/i.test(values.website.trim())) e.website = "Enter a full address starting with http:// or https://";
    if (values.description.trim().length > 2000) e.description = "Description can be at most 2000 characters.";
    setErrors((x) => ({ logo: x.logo, ...e }));
    return Object.keys(e).length === 0 && !errors.logo;
  };

  const save = async () => {
    if (saving || !validate()) return;
    const body = new FormData();
    Object.entries(values).forEach(([key, val]) => body.append(key, val.trim()));
    if (logoFile) body.append("logo", logoFile);
    setSaving(true);
    try {
      await companyService.updateMyCompany(body);
      toast.success(status === "Rejected" ? "Details submitted again for approval" : "Company profile saved");
      setLogoFile(null);
      await refresh();
      if (status === "Rejected") navigate(PATHS.COMPANY.APPROVAL_PENDING);
    } catch (err) {
      // keep everything the user typed; show the server message under the right field
      setErrors((x) => ({ logo: x.logo, ...fieldErrorsFromApi(err, LABELS) }));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const viewProof = async () => {
    try { await openCompanyFile(company?.proofUrl); } catch (err) { toast.error(getErrorMessage(err, "Could not open the proof document.")); }
  };

  const logoShown = logoPreview || storedLogo;
  const proofName = splitStoredPath(company?.proofUrl)?.name;
  const proofExt = proofName?.includes(".") ? proofName.split(".").pop().toUpperCase() : "";

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      {/* LEFT: Company Details */}
      <Card title="Company Details">
        <Input label="Company Name" required value={values.companyName} onChange={set("companyName")} error={errors.companyName} disabled={!editable} maxLength={120} />
        <Input label="Street" value={values.street} onChange={set("street")} error={errors.street} disabled={!editable} maxLength={200} />
        <div className="grid gap-x-4 sm:grid-cols-3">
          <Input label="City" value={values.city} onChange={set("city")} error={errors.city} disabled={!editable} maxLength={80} />
          <Input label="State" value={values.state} onChange={set("state")} error={errors.state} disabled={!editable} maxLength={80} />
          <Input label="ZIP Code" value={values.zipCode} onChange={set("zipCode")} error={errors.zipCode} disabled={!editable} maxLength={10} />
        </div>
        <Field label="Website" htmlFor="company-website" error={errors.website}>
          <div className="relative">
            <Link2 size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-link" aria-hidden="true" />
            <input id="company-website" type="url" value={values.website} onChange={set("website")} disabled={!editable} maxLength={200} placeholder="https://www.example.com"
              aria-invalid={Boolean(errors.website)} className={cn("input pl-10", errors.website && "input-error")} />
          </div>
        </Field>
        <Textarea label="Description" rows={4} value={values.description} onChange={set("description")} error={errors.description} disabled={!editable} maxLength={2000} />
        <div className="flex justify-end">
          <Button icon={Save} loading={saving} disabled={!editable} onClick={save}>{status === "Rejected" ? "Save and resubmit" : "Save Changes"}</Button>
        </div>
      </Card>

      {/* RIGHT: Logo + Proof */}
      <div className="flex flex-col gap-5">
        <Card title="Company Logo">
          <div className="flex flex-wrap items-center gap-5">
            <div className="grid h-32 w-32 flex-none place-items-center overflow-hidden rounded-lg border border-line bg-surface p-3 shadow-card">
              {logoShown ? <img src={logoShown} alt="Company logo" className="h-full w-full object-contain" /> : <Building2 size={48} className="text-muted" aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" className="hidden" onChange={pickLogo} />
              <Button variant="secondary" icon={Upload} disabled={!editable} onClick={() => fileRef.current?.click()}>{logoFile ? "Change selected logo" : "Change Logo"}</Button>
              <p className="mb-0 mt-2 text-caption text-muted">JPG or PNG, max 2 MB</p>
              {logoFile && <p className="m-0 mt-1 break-all text-caption text-body">{logoFile.name} (saved when you press Save)</p>}
              {errors.logo && <p className="error-text" role="alert">{errors.logo}</p>}
            </div>
          </div>
        </Card>

        <Card title="Proof Document">
          <div className="mb-3 flex items-start gap-3 rounded-md border border-line bg-tint-blue-bg p-4">
            <Lock size={20} className="mt-0.5 flex-none text-link" aria-hidden="true" />
            <div>
              <p className="m-0 text-sm font-bold text-heading">{approved ? "Read-only after approval" : "Proof of your company"}</p>
              <p className="m-0 mt-0.5 text-sm text-body">
                {approved ? "This document is locked because your company profile has been approved." : "The document you uploaded at registration. It is reviewed by the college coordinator."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-md border border-line bg-surface p-3">
            <span className="grid h-11 w-11 flex-none place-items-center rounded-md bg-tint-pink-chip text-tint-pink-icon"><FileText size={22} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <p className="m-0 truncate text-sm font-semibold text-heading">{proofName || "No document uploaded"}</p>
              <p className="m-0 text-caption text-muted">
                {[proofExt && `${proofExt} document`, company?.approvedOn && `Approved on ${formatDateOnly(String(company.approvedOn).slice(0, 10))}`].filter(Boolean).join(" • ") || "-"}
              </p>
            </div>
            <IconButton icon={Eye} label="View proof document" disabled={!company?.proofUrl} onClick={viewProof} />
          </div>
          {(!approved || !company?.proofUrl) && <ProofUpload onDone={refresh} />}
        </Card>

        <Card title="Certificate Format">
          <CertificateFormat company={company} disabled={!approved} onDone={refresh} />
        </Card>
      </div>
    </div>
  );
}

export default function CompanyProfile() {
  const { company, status, refresh } = useCompany();
  const view = STATUS_VIEW[status] || STATUS_VIEW.Pending;
  return (
    <div>
      <PageHeader title="Company Profile" subtitle="Manage your company details and verification documents."
        actions={(
          <div className={cn("flex flex-wrap items-center gap-3 rounded-pill border px-4 py-2 text-sm font-medium", view.box)}>
            <StatusBadge status={status} />
            <span>{view.text}</span>
          </div>
        )} />
      {status === "Rejected" && (
        <AlertBanner tone="danger" title="Rejected" className="mb-5">
          {company?.rejectReason || "Please correct your details and submit them again."}
        </AlertBanner>
      )}
      <ProfileForm key={company?._id} company={company} status={status} refresh={refresh} />
    </div>
  );
}
