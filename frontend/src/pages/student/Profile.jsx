import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  GraduationCap,
  Mail,
  Pencil,
  Phone,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  DataState,
  Input,
  PageHeader,
  StatusBadge,
  useToast,
} from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import * as studentService from "../../services/studentService.js";
import { getErrorMessage } from "../../services/api.js";
import { openByApiPath } from "../../services/fileService.js";

const EMPTY_FORM = {
  name: "",
  department: "",
  year: "",
  cgpa: "",
  phone: "",
};

const FIELD_LABELS = {
  name: "Name",
  department: "Department",
  year: "Year",
  cgpa: "CGPA",
  phone: "Phone",
  skills: "Skills",
  resumeUrl: "Resume",
};

const RESUME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_RESUME_SIZE = 5 * 1024 * 1024;

function DetailRow({ label, value }) {
  return (
    <div className="grid gap-1 border-b border-line py-3 last:border-0 sm:grid-cols-[140px_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="m-0 break-words text-sm font-semibold text-heading">
        {value || "—"}
      </dd>
    </div>
  );
}

export default function Profile() {
  const toast = useToast();
  const resumeInputRef = useRef(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [openingResume, setOpeningResume] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const { data: profile, loading, error, reload } = useFetch(() =>
    studentService.getMyProfile()
  );

  // Return before rendering profile fields. DataState children are evaluated
  // before DataState renders, so they cannot safely guard a null profile.
  if (loading) {
    return <DataState loading />;
  }

  if (error) {
    return <DataState error={error} onRetry={reload} />;
  }

  if (!profile) {
    return (
      <DataState
        empty
        emptyTitle="Profile unavailable"
        emptyText="Your student profile could not be loaded."
      />
    );
  }

  function syncForm(profileData = profile) {
    setForm({
      name: profileData.name ?? "",
      department: profileData.department ?? "",
      year: profileData.year ?? "",
      cgpa: profileData.cgpa ?? "",
      phone: profileData.phone ?? "",
    });
    setSkills(Array.isArray(profileData.skills) ? profileData.skills : []);
  }

  function startEditing() {
    syncForm();
    setEditing(true);
    setFormError("");
    setFieldErrors({});
  }

  function cancelEditing() {
    syncForm();
    setSkillInput("");
    setEditing(false);
    setFormError("");
    setFieldErrors({});
  }

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  }

  function addSkill() {
    const candidates = skillInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const next = [...skills];

    for (const skill of candidates) {
      if (skill.length > 40) {
        setFieldErrors((current) => ({
          ...current,
          skills: "Each skill must be 40 characters or fewer.",
        }));
        return;
      }
      if (!next.some((item) => item.toLowerCase() === skill.toLowerCase())) {
        if (next.length >= 20) {
          setFieldErrors((current) => ({
            ...current,
            skills: "You can add up to 20 skills.",
          }));
          return;
        }
        next.push(skill);
      }
    }

    setSkills(next);
    setSkillInput("");
    setFieldErrors((current) => ({ ...current, skills: "" }));
  }

  function validate() {
    const errors = {};
    const name = form.name.trim();
    const department = form.department.trim();
    const year = String(form.year).trim();
    const phone = form.phone.trim();

    if (name && (name.length < 2 || name.length > 80)) {
      errors.name = "Name must be between 2 and 80 characters.";
    }
    if (department && (department.length < 2 || department.length > 80)) {
      errors.department = "Department must be between 2 and 80 characters.";
    }
    if (year && (year.length < 2 || year.length > 30)) {
      errors.year = "Year must be between 2 and 30 characters.";
    }
    if (
      form.cgpa !== "" &&
      (!Number.isFinite(Number(form.cgpa)) ||
        Number(form.cgpa) < 0 ||
        Number(form.cgpa) > 10)
    ) {
      errors.cgpa = "CGPA must be between 0 and 10.";
    }
    if (phone && !/^[0-9]{7,15}$/.test(phone)) {
      errors.phone = "Phone must contain 7 to 15 digits.";
    }
    if (skills.length > 20 || skills.some((skill) => skill.length > 40)) {
      errors.skills = "Add up to 20 skills, with no more than 40 characters each.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function saveProfile(event) {
    event.preventDefault();
    setFormError("");
    if (!validate()) return;

    const body = { skills };
    if (form.name.trim()) body.name = form.name.trim();
    if (form.department.trim()) body.department = form.department.trim();
    if (String(form.year).trim()) body.year = String(form.year).trim();
    if (form.cgpa !== "") body.cgpa = Number(form.cgpa);
    if (form.phone.trim()) body.phone = form.phone.trim();

    setSaving(true);
    try {
      await studentService.updateMyProfile(body);
      toast.success("Profile saved.");
      setEditing(false);
      await reload();
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function uploadResume(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedExtension = /\.(pdf|docx)$/i.test(file.name);
    const allowedMime = !file.type || RESUME_TYPES.includes(file.type);

    if (!allowedExtension || !allowedMime) {
      toast.error("Choose a PDF or DOCX resume.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_RESUME_SIZE) {
      toast.error("Resume must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    const body = new FormData();
    body.append("file", file);

    setUploading(true);
    try {
      await studentService.uploadResume(body);
      toast.success("Resume uploaded.");
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function viewResume() {
    if (!profile.resumeUrl) return;
    setOpeningResume(true);
    try {
      await openByApiPath(profile.resumeUrl);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not open the resume."));
    } finally {
      setOpeningResume(false);
    }
  }

  const missingFields = Array.isArray(profile.missingProfileFields)
    ? profile.missingProfileFields
    : [];
  const verified = profile.verificationStatus === "Verified";

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="View and manage your personal and academic information."
        actions={
          editing ? (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                icon={X}
                onClick={cancelEditing}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="student-profile-form"
                loading={saving}
                disabled={uploading}
              >
                Save changes
              </Button>
            </div>
          ) : (
            <Button variant="secondary" icon={Pencil} onClick={startEditing}>
              Edit profile
            </Button>
          )
        }
      />

      {formError && (
        <p
          className="mb-4 rounded-md border border-danger-dot bg-danger-bg p-3 text-sm text-danger-text"
          role="alert"
        >
          {formError}
        </p>
      )}

      <div className="grid gap-5">
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center gap-4 bg-topbar p-5 text-white sm:p-7">
            <div className="rounded-full border-4 border-white/70 bg-surface p-1">
              <Avatar name={profile.name || "Student"} size={76} />
            </div>
            <div className="min-w-0">
              <h2 className="m-0 break-words text-2xl font-bold text-white">
                {profile.name || "Student"}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-sm text-white/90">Student</span>
                {profile.verificationStatus && (
                  <StatusBadge status={profile.verificationStatus} />
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-3">
            <p className="m-0 flex min-w-0 items-center gap-2 text-sm text-body">
              <Mail size={17} className="shrink-0 text-link" aria-hidden="true" />
              <span className="truncate">{profile.email || "Email not added"}</span>
            </p>
            <p className="m-0 flex items-center gap-2 text-sm text-body">
              <Phone size={17} className="shrink-0 text-link" aria-hidden="true" />
              {profile.phone || "Phone not added"}
            </p>
            <p className="m-0 flex items-center gap-2 text-sm text-body">
              <GraduationCap
                size={18}
                className="shrink-0 text-link"
                aria-hidden="true"
              />
              {profile.rollNumber || "Roll number not available"}
            </p>
          </div>
        </Card>

        <form
          id="student-profile-form"
          onSubmit={saveProfile}
          noValidate
          className="grid items-start gap-5 lg:grid-cols-2"
        >
          <Card title="Personal Information">
            {editing ? (
              <>
                <Input
                  label="Full name"
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  error={fieldErrors.name}
                />
                <Input
                  label="Mobile number"
                  value={form.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  error={fieldErrors.phone}
                />
                <Input label="Email address" value={profile.email || ""} disabled />
                <Input
                  label="Roll / enrollment number"
                  value={profile.rollNumber || ""}
                  disabled
                />
              </>
            ) : (
              <dl className="m-0">
                <DetailRow label="Full name" value={profile.name} />
                <DetailRow label="Email address" value={profile.email} />
                <DetailRow label="Mobile number" value={profile.phone} />
                <DetailRow
                  label="Verification"
                  value={profile.verificationStatus}
                />
              </dl>
            )}
          </Card>

          <Card title="Academic Information">
            {editing ? (
              <>
                <Input
                  label="Department"
                  value={form.department}
                  onChange={(event) =>
                    updateField("department", event.target.value)
                  }
                  error={fieldErrors.department}
                  disabled={verified}
                  hint={
                    verified
                      ? "Department is locked after verification."
                      : undefined
                  }
                />
                <Input
                  label="Year / semester"
                  value={form.year}
                  onChange={(event) => updateField("year", event.target.value)}
                  error={fieldErrors.year}
                />
                <Input
                  label="CGPA"
                  type="number"
                  min="0"
                  max="10"
                  step="0.01"
                  value={form.cgpa}
                  onChange={(event) => updateField("cgpa", event.target.value)}
                  error={fieldErrors.cgpa}
                />
              </>
            ) : (
              <dl className="m-0">
                <DetailRow label="Department" value={profile.department} />
                <DetailRow label="Year / semester" value={profile.year} />
                <DetailRow label="Roll number" value={profile.rollNumber} />
                <DetailRow
                  label="CGPA"
                  value={
                    profile.cgpa === null || profile.cgpa === undefined
                      ? ""
                      : String(profile.cgpa)
                  }
                />
              </dl>
            )}
          </Card>

          <Card title="Skills">
            {editing && (
              <div className="mb-4 flex flex-wrap items-end gap-2">
                <Input
                  label="Add skill"
                  placeholder="Enter skill or comma-separated skills"
                  value={skillInput}
                  onChange={(event) => setSkillInput(event.target.value)}
                  fieldClassName="mb-0 min-w-48 flex-1"
                  error={fieldErrors.skills}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addSkill();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={addSkill}
                  disabled={!skillInput.trim()}
                >
                  Add
                </Button>
              </div>
            )}

            {!editing && fieldErrors.skills && (
              <p className="error-text" role="alert">
                {fieldErrors.skills}
              </p>
            )}

            {skills.length ? (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {skills.map((skill) => (
                  <li
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-pill bg-ice-100 px-3 py-1.5 text-sm font-semibold text-heading"
                  >
                    {skill}
                    {editing && (
                      <button
                        type="button"
                        className="ml-1 rounded-full px-1 text-link"
                        aria-label={`Remove ${skill}`}
                        onClick={() =>
                          setSkills((current) =>
                            current.filter((item) => item !== skill)
                          )
                        }
                      >
                        ×
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-sm text-muted">
                No skills have been added yet.
              </p>
            )}
          </Card>

          <Card title="Profile Completion">
            {missingFields.length ? (
              <>
                <p className="mt-0 text-sm text-body">
                  Complete the required fields below.
                </p>
                <ul className="m-0 list-none space-y-2 p-0">
                  {missingFields.map((field) => (
                    <li key={field} className="flex items-center gap-2 text-sm">
                      <span className="h-2.5 w-2.5 rounded-full bg-warning-dot" />
                      {FIELD_LABELS[field] || field}
                    </li>
                  ))}
                </ul>
                {!editing && (
                  <Button
                    variant="secondary"
                    className="mt-4"
                    onClick={startEditing}
                  >
                    Complete profile
                  </Button>
                )}
              </>
            ) : (
              <p className="m-0 flex items-center gap-2 text-sm text-success-text">
                <CheckCircle2 size={18} aria-hidden="true" />
                No missing profile fields reported.
              </p>
            )}
          </Card>
        </form>

        {editing && (
          <div className="flex gap-2">
            <Button type="submit" form="student-profile-form" loading={saving}>
              Save changes
            </Button>
            <Button
              variant="secondary"
              icon={X}
              onClick={cancelEditing}
              disabled={saving}
            >
              Cancel
            </Button>
          </div>
        )}

        <Card title="Resume">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="m-0 flex items-center gap-2 font-semibold text-heading">
                <FileText size={18} className="text-link" aria-hidden="true" />
                {profile.resumeUrl ? "Resume uploaded" : "No resume uploaded"}
              </p>
              <p className="mb-0 mt-1 text-sm text-muted">
                PDF or DOCX, maximum 5 MB.
              </p>
            </div>

            <div className="flex gap-2">
              {profile.resumeUrl && (
                <Button
                  variant="secondary"
                  onClick={viewResume}
                  loading={openingResume}
                  disabled={uploading}
                >
                  View resume
                </Button>
              )}
              <input
                ref={resumeInputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                aria-label="Choose PDF or DOCX resume"
                onChange={uploadResume}
                disabled={uploading}
              />
              <Button
                icon={Upload}
                onClick={() => resumeInputRef.current?.click()}
                loading={uploading}
                disabled={saving}
              >
                Upload resume
              </Button>
            </div>
          </div>
        </Card>

        {profile.verificationStatus === "Rejected" && profile.rejectReason && (
          <div className="rounded-md border border-danger-dot bg-danger-bg p-4 text-sm text-danger-text">
            <p className="mb-1 mt-0 font-semibold">Verification rejected</p>
            <p className="m-0">{profile.rejectReason}</p>
          </div>
        )}

        {profile.verificationStatus === "Pending" && (
          <div className="rounded-md border border-warning-dot bg-warning-bg p-4 text-sm text-warning-text">
            <p className="mb-1 mt-0 font-semibold">Verification pending</p>
            <p className="m-0">Your profile is under review.</p>
          </div>
        )}
      </div>
    </div>
  );
}