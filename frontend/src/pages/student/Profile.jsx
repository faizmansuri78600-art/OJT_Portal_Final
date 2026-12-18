import { useEffect, useRef, useState } from "react";
import {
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

const ACCEPTED_RESUME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const MAX_RESUME_SIZE = 5 * 1024 * 1024;

export default function Profile() {
  const toast = useToast();
  const resumeInputRef = useRef(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [openingResume, setOpeningResume] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState("");

  const {
    data: profile,
    loading,
    error,
    reload,
  } = useFetch(() => studentService.getMyProfile());

  useEffect(() => {
    if (!profile) return;

    setForm({
      name: profile.name ?? "",
      department: profile.department ?? "",
      year: profile.year ?? "",
      cgpa: profile.cgpa ?? "",
      phone: profile.phone ?? "",
    });
    setSkills(Array.isArray(profile.skills) ? profile.skills : []);
  }, [profile]);

  function updateFormField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
    setFormError("");
  }

  function addSkills() {
    const candidates = skillInput
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);

    if (!candidates.length) return;

    const nextSkills = [...skills];
    let errorMessage = "";

    for (const skill of candidates) {
      if (skill.length > 40) {
        errorMessage = "Each skill must be 40 characters or fewer.";
        break;
      }

      const alreadyAdded = nextSkills.some(
        (existing) => existing.toLowerCase() === skill.toLowerCase()
      );

      if (alreadyAdded) continue;

      if (nextSkills.length >= 20) {
        errorMessage = "You can add up to 20 skills.";
        break;
      }

      nextSkills.push(skill);
    }

    setSkills(nextSkills);
    setSkillInput("");
    setFieldErrors((current) => ({ ...current, skills: errorMessage }));
  }

  function removeSkill(skillToRemove) {
    setSkills((current) => current.filter((skill) => skill !== skillToRemove));
    setFieldErrors((current) => ({ ...current, skills: "" }));
  }

  function validateForm() {
    const nextErrors = {};
    const name = form.name.trim();
    const department = form.department.trim();
    const year = String(form.year).trim();
    const phone = form.phone.trim();

    if (name && (name.length < 2 || name.length > 80)) {
      nextErrors.name = "Name must be between 2 and 80 characters.";
    }

    if (department && (department.length < 2 || department.length > 80)) {
      nextErrors.department =
        "Department must be between 2 and 80 characters.";
    }

    // Current backend Joi schema accepts year as a string of 2 to 30 characters.
    if (year && (year.length < 2 || year.length > 30)) {
      nextErrors.year = "Year must be between 2 and 30 characters.";
    }

    if (form.cgpa !== "") {
      const cgpa = Number(form.cgpa);
      if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
        nextErrors.cgpa = "CGPA must be a number between 0 and 10.";
      }
    }

    if (phone && !/^[0-9]{7,15}$/.test(phone)) {
      nextErrors.phone = "Phone must contain 7 to 15 digits.";
    }

    if (skills.length > 20) {
      nextErrors.skills = "You can add up to 20 skills.";
    }

    if (skills.some((skill) => !skill.trim() || skill.length > 40)) {
      nextErrors.skills = "Each skill must be between 1 and 40 characters.";
    }

    const uniqueSkills = new Set(skills.map((skill) => skill.toLowerCase()));
    if (uniqueSkills.size !== skills.length) {
      nextErrors.skills = "Remove duplicate skills before saving.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function saveProfile(event) {
    event.preventDefault();
    setFormError("");

    if (!validateForm()) return;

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

    const lowerName = file.name.toLowerCase();
    const hasAllowedExtension =
      lowerName.endsWith(".pdf") || lowerName.endsWith(".docx");
    const hasAllowedMime =
      !file.type || ACCEPTED_RESUME_TYPES.includes(file.type);

    if (!hasAllowedExtension || !hasAllowedMime) {
      toast.error("Choose a PDF or DOCX resume.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_RESUME_SIZE) {
      toast.error("Resume must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    setSelectedFileName(file.name);

    try {
      await studentService.uploadResume(formData);
      toast.success("Resume uploaded.");
      setSelectedFileName("");
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function viewResume() {
    if (!profile?.resumeUrl) return;

    setOpeningResume(true);

    try {
      await openByApiPath(profile.resumeUrl);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not open the resume."));
    } finally {
      setOpeningResume(false);
    }
  }

  const missingFields = Array.isArray(profile?.missingProfileFields)
    ? profile.missingProfileFields
    : [];

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="Keep your student details and resume up to date."
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!profile}
        emptyTitle="Profile unavailable"
        emptyText="Your student profile could not be loaded."
      >
        <div className="grid gap-5">
          <Card title="Profile">
            <form onSubmit={saveProfile} noValidate>
              {formError && (
                <p
                  className="mb-4 rounded-md border border-danger-dot bg-danger-bg p-3 text-sm text-danger-text"
                  role="alert"
                >
                  {formError}
                </p>
              )}

              <div className="grid gap-x-5 sm:grid-cols-2">
                <Input
                  label="Name"
                  value={form.name}
                  onChange={(event) =>
                    updateFormField("name", event.target.value)
                  }
                  error={fieldErrors.name}
                  autoComplete="name"
                />

                <Input
                  label="Department"
                  value={form.department}
                  onChange={(event) =>
                    updateFormField("department", event.target.value)
                  }
                  error={fieldErrors.department}
                  disabled={profile.verificationStatus === "Verified"}
                  hint={
                    profile.verificationStatus === "Verified"
                      ? "Department is locked after verification."
                      : undefined
                  }
                />

                <Input
                  label="Year"
                  value={form.year}
                  onChange={(event) =>
                    updateFormField("year", event.target.value)
                  }
                  error={fieldErrors.year}
                  placeholder="Enter your year"
                />

                <Input
                  label="CGPA"
                  type="number"
                  min="0"
                  max="10"
                  step="0.01"
                  value={form.cgpa}
                  onChange={(event) =>
                    updateFormField("cgpa", event.target.value)
                  }
                  error={fieldErrors.cgpa}
                />

                <Input
                  label="Phone"
                  type="tel"
                  inputMode="numeric"
                  value={form.phone}
                  onChange={(event) =>
                    updateFormField("phone", event.target.value)
                  }
                  error={fieldErrors.phone}
                  autoComplete="tel"
                />

                <div className="mb-4">
                  <p className="label">Skills</p>

                  <div className="flex flex-wrap items-end gap-2">
                    <Input
                      aria-label="Add a skill"
                      placeholder="Enter one or more skills"
                      value={skillInput}
                      onChange={(event) => setSkillInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === ",") {
                          event.preventDefault();
                          addSkills();
                        }
                      }}
                      fieldClassName="mb-0 min-w-44 flex-1"
                      hint="Press Enter or use commas to add skills."
                    />

                    <Button
                      type="button"
                      variant="secondary"
                      onClick={addSkills}
                      disabled={!skillInput.trim()}
                    >
                      Add skill
                    </Button>
                  </div>

                  <p className="mb-2 mt-2 text-caption text-muted">
                    {skills.length} of 20 skills
                  </p>

                  {fieldErrors.skills && (
                    <p className="error-text" role="alert">
                      {fieldErrors.skills}
                    </p>
                  )}

                  {skills.length > 0 && (
                    <ul className="mt-3 flex list-none flex-wrap gap-2 p-0">
                      {skills.map((skill) => (
                        <li key={skill}>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="rounded-pill border border-line"
                            aria-label={`Remove ${skill}`}
                            onClick={() => removeSkill(skill)}
                          >
                            {skill} <span aria-hidden="true">×</span>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="mb-5 grid gap-4 rounded-md border border-line bg-surface-alt p-4 sm:grid-cols-2">
                <div>
                  <p className="mb-1 text-caption font-semibold text-muted">
                    Roll number
                  </p>
                  <p className="m-0 font-semibold text-heading">
                    {profile.rollNumber || "—"}
                  </p>
                </div>

                <div>
                  <p className="mb-1 text-caption font-semibold text-muted">
                    Email
                  </p>
                  <p className="m-0 break-all font-semibold text-heading">
                    {profile.email || "—"}
                  </p>
                </div>
              </div>

              <Button type="submit" loading={saving} disabled={uploading}>
                Save profile
              </Button>
            </form>
          </Card>

          <Card title="Resume">
            <div className="flex flex-wrap items-center gap-3">
              {profile.resumeUrl ? (
                <Button
                  type="button"
                  variant="secondary"
                  loading={openingResume}
                  onClick={viewResume}
                  disabled={uploading}
                >
                  View current resume
                </Button>
              ) : (
                <p className="m-0 text-sm text-muted">
                  No resume has been uploaded yet.
                </p>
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
                type="button"
                loading={uploading}
                disabled={saving}
                onClick={() => resumeInputRef.current?.click()}
              >
                Upload resume
              </Button>
            </div>

            {selectedFileName && (
              <p className="mb-0 mt-3 text-sm text-muted">
                Selected file: {selectedFileName}
              </p>
            )}

            <p className="mb-0 mt-3 text-caption text-muted">
              PDF or DOCX only. Maximum file size: 5 MB.
            </p>
          </Card>

          <Card title="Verification status">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={profile.verificationStatus} />
              {profile.rollNumber && (
                <span className="text-sm text-muted">
                  Roll number: {profile.rollNumber}
                </span>
              )}
            </div>

            {profile.verificationStatus === "Rejected" &&
              profile.rejectReason && (
                <p className="mb-0 mt-3 text-sm text-danger-text">
                  {profile.rejectReason}
                </p>
              )}

            {missingFields.length > 0 && (
              <div className="mt-4 rounded-md border border-warning-dot bg-warning-bg p-4 text-sm text-warning-text">
                <p className="mb-2 font-semibold">
                  Complete these fields before applying:
                </p>
                <ul className="mb-0 mt-0 list-disc space-y-1 pl-5">
                  {missingFields.map((field) => (
                    <li key={field}>{FIELD_LABELS[field] || field}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      </DataState>
    </div>
  );
}