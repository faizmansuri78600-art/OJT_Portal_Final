
import { useState } from "react";
import { Link } from "react-router-dom";

import * as authService from "../../services/authService.js";
import { useToast } from "../../components/common/index.js";

const initialStudent = {
  name: "",
  email: "",
  rollNumber: "",
  department: "",
  year: "",
  password: "",
  confirmPassword: "",
};

const initialCompany = {
  companyName: "",
  address: "",
  website: "",
  contactPerson: "",
  designation: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

function validatePassword(password) {
  return password.length >= 8 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password);
}

function getErrorDetails(error) {
  const status = error?.response?.status;
  const data = error?.response?.data;

  return {
    status,
    message:
      data?.message ||
      data?.error ||
      error?.message ||
      "Something went wrong. Please try again.",
    errors: data?.errors || data?.fieldErrors || {},
  };
}

export default function Register() {
  const toast = useToast();

  const [role, setRole] = useState("");
  const [student, setStudent] = useState(initialStudent);
  const [company, setCompany] = useState(initialCompany);

  const [proofFile, setProofFile] = useState(null);
  const [fileError, setFileError] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [success, setSuccess] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const currentData = role === "Student" ? student : company;

  const updateField = (event) => {
    const { name, value } = event.target;

    if (role === "Student") {
      setStudent((previous) => ({
        ...previous,
        [name]: value,
      }));
    } else {
      setCompany((previous) => ({
        ...previous,
        [name]: value,
      }));
    }

    setFieldErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    setFieldErrors({});
    setFileError("");
    setSuccess(false);
  };

  const validateForm = () => {
    const errors = {};

    if (role === "Student") {
      if (!student.name.trim()) {
        errors.name = "Name is required.";
      }

      if (!student.email.trim()) {
        errors.email = "Email is required.";
      }

      if (!student.rollNumber.trim()) {
        errors.rollNumber = "Roll number is required.";
      }

      if (!student.department.trim()) {
        errors.department = "Department is required.";
      }

      if (!student.year.trim()) {
        errors.year = "Year is required.";
      }
    }

    if (role === "CompanyCoordinator") {
      if (!company.companyName.trim()) {
        errors.companyName = "Company name is required.";
      }

      if (!company.address.trim()) {
        errors.address = "Address is required.";
      }

      if (!company.contactPerson.trim()) {
        errors.contactPerson = "Contact person is required.";
      }

      if (!company.designation.trim()) {
        errors.designation = "Designation is required.";
      }

      if (!company.email.trim()) {
        errors.email = "Email is required.";
      }

      if (!proofFile) {
        errors.file = "Please upload company proof.";
      }
    }

    if (!currentData.password) {
      errors.password = "Password is required.";
    } else if (!validatePassword(currentData.password)) {
      errors.password =
        "Password must contain at least 8 characters, a letter and a number.";
    }

    if (!currentData.confirmPassword) {
      errors.confirmPassword = "Confirm your password.";
    } else if (
      currentData.password !== currentData.confirmPassword
    ) {
      errors.confirmPassword = "Passwords do not match.";
    }

    if (
      currentData.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(currentData.email)
    ) {
      errors.email = "Enter a valid email address.";
    }

    if (
      role === "CompanyCoordinator" &&
      company.website &&
      !/^https?:\/\/.+/i.test(company.website)
    ) {
      errors.website =
        "Website must start with http:// or https://.";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setProofFile(null);
    setFileError("");

    if (!file) return;

    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      setFileError("Only PDF, JPG and PNG files are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFileError("File size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setProofFile(file);
    setFieldErrors((previous) => ({
      ...previous,
      file: "",
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!role) {
      toast.error("Please select Student or Company.");
      return;
    }

    if (!validateForm()) {
      toast.error("Please correct the highlighted fields.");
      return;
    }

    setSubmitting(true);
    setFieldErrors({});

    try {
      if (role === "Student") {
        const payload = {
          role: "Student",
          name: student.name.trim(),
          email: student.email.trim().toLowerCase(),
          rollNumber: student.rollNumber.trim(),
          department: student.department.trim(),
          year: student.year.trim(),
          password: student.password,
        };

        await authService.register(payload);
      } else {
        const payload = new FormData();

        payload.append("role", "CompanyCoordinator");
        payload.append("companyName", company.companyName.trim());
        payload.append("address", company.address.trim());
        payload.append("website", company.website.trim());
        payload.append("contactPerson", company.contactPerson.trim());
        payload.append("designation", company.designation.trim());
        payload.append("email", company.email.trim().toLowerCase());
        payload.append("password", company.password);
        payload.append("file", proofFile);

        await authService.register(payload);
      }

      setSuccess(true);
      toast.success("Registration submitted successfully.");
    } catch (error) {
      const details = getErrorDetails(error);

      if (details.status === 409) {
        const message = details.message.toLowerCase();

        if (
          message.includes("roll") &&
          message.includes("registered")
        ) {
          setFieldErrors({
            rollNumber: "Roll number already registered.",
          });
        } else if (
          message.includes("email") &&
          message.includes("registered")
        ) {
          setFieldErrors({
            email: "Email already registered.",
          });
        } else {
          setFieldErrors(details.errors);
        }

        toast.error(details.message);
      } else if (details.errors && Object.keys(details.errors).length) {
        setFieldErrors(details.errors);
        toast.error("Please check the highlighted fields.");
      } else {
        toast.error(details.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    const email = currentData.email.trim().toLowerCase();

    if (!email) {
      toast.error("Email address is missing.");
      return;
    }

    setResending(true);

    try {
      await authService.resendVerification({ email });
      toast.success("Verification email sent. Please check your inbox.");
    } catch (error) {
      toast.error(getErrorDetails(error).message);
    } finally {
      setResending(false);
    }
  };

  const renderField = ({
    label,
    name,
    type = "text",
    placeholder,
    required = true,
    autoComplete,
  }) => (
    <div className="space-y-1.5">
      <label
        htmlFor={name}
        className="block text-sm font-semibold text-heading"
      >
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={currentData[name] || ""}
        onChange={updateField}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        className={`w-full h-control rounded-lg border bg-surface px-3 text-body outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 ${
          fieldErrors[name]
            ? "border-red-500"
            : "border-line"
        }`}
      />

      {fieldErrors[name] && (
        <p className="text-xs text-red-600">
          {fieldErrors[name]}
        </p>
      )}
    </div>
  );

  if (success) {
    return (
      <main className="min-h-screen bg-page px-4 py-12 flex items-center justify-center">
        <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
          <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
            ✓
          </div>

          <h1 className="text-2xl font-bold text-heading">
            Registration Successful!
          </h1>

          <p className="mt-3 text-sm leading-6 text-muted">
            Check your email to verify your account. Please open
            the verification link sent to your registered email.
          </p>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="mt-5 text-sm font-semibold text-link underline disabled:opacity-50"
          >
            {resending
              ? "Sending..."
              : "Resend verification email"}
          </button>

          <div className="mt-7">
            <Link
              to="/login"
              className="inline-flex h-control w-full items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-fg hover:opacity-90"
            >
              Go to Login
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-page px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-8 text-center">
          <Link
            to="/"
            className="text-sm font-bold tracking-widest text-primary"
          >
            AISC OJT PORTAL
          </Link>

          <h1 className="mt-4 text-3xl font-bold text-heading">
            Create Your Account
          </h1>

          <p className="mt-2 text-sm text-muted">
            Register to access the On Job Training portal.
          </p>
        </header>

        <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-8">
          <h2 className="mb-4 text-lg font-bold text-heading">
            Choose Account Type
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleRoleChange("Student")}
              className={`rounded-xl border p-5 text-left transition ${
                role === "Student"
                  ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                  : "border-line hover:border-primary"
              }`}
            >
              <span className="text-2xl">🎓</span>
              <span className="mt-3 block font-bold text-heading">
                Student
              </span>
              <span className="mt-1 block text-sm text-muted">
                Register for OJT training and opportunities.
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleChange("CompanyCoordinator")}
              className={`rounded-xl border p-5 text-left transition ${
                role === "CompanyCoordinator"
                  ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                  : "border-line hover:border-primary"
              }`}
            >
              <span className="text-2xl">🏢</span>
              <span className="mt-3 block font-bold text-heading">
                Company
              </span>
              <span className="mt-1 block text-sm text-muted">
                Register your company to participate in OJT.
              </span>
            </button>
          </div>

          {role && (
            <form
              onSubmit={handleSubmit}
              className="mt-8 space-y-5"
              noValidate
            >
              <div className="border-b border-line pb-4">
                <h2 className="text-xl font-bold text-heading">
                  {role === "Student"
                    ? "Student Information"
                    : "Company Information"}
                </h2>

                <p className="mt-1 text-sm text-muted">
                  Fill in the details below to create your account.
                </p>
              </div>

              {role === "Student" ? (
                <div className="grid gap-5 sm:grid-cols-2">
                  {renderField({
                    label: "Full Name",
                    name: "name",
                    placeholder: "Enter your full name",
                    autoComplete: "name",
                  })}

                  {renderField({
                    label: "Email Address",
                    name: "email",
                    type: "email",
                    placeholder: "Enter your email",
                    autoComplete: "email",
                  })}

                  {renderField({
                    label: "Roll Number",
                    name: "rollNumber",
                    placeholder: "Enter your roll number",
                  })}

                  {renderField({
                    label: "Department",
                    name: "department",
                    placeholder: "Enter your department",
                  })}

                  {renderField({
                    label: "Year",
                    name: "year",
                    placeholder: "Enter your academic year",
                  })}
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                  {renderField({
                    label: "Company Name",
                    name: "companyName",
                    placeholder: "Enter company name",
                  })}

                  {renderField({
                    label: "Email Address",
                    name: "email",
                    type: "email",
                    placeholder: "Enter company email",
                    autoComplete: "email",
                  })}

                  <div className="sm:col-span-2">
                    {renderField({
                      label: "Company Address",
                      name: "address",
                      placeholder: "Enter company address",
                    })}
                  </div>

                  {renderField({
                    label: "Website",
                    name: "website",
                    type: "url",
                    placeholder: "https://example.com",
                    required: false,
                  })}

                  {renderField({
                    label: "Contact Person",
                    name: "contactPerson",
                    placeholder: "Enter contact person name",
                  })}

                  {renderField({
                    label: "Designation",
                    name: "designation",
                    placeholder: "Enter designation",
                  })}

                  <div className="space-y-2 sm:col-span-2">
                    <label
                      htmlFor="company-proof"
                      className="block text-sm font-semibold text-heading"
                    >
                      Company Proof Document
                      <span className="text-red-500"> *</span>
                    </label>

                    <input
                      id="company-proof"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      onChange={handleFileChange}
                      className="block w-full rounded-lg border border-line bg-surface p-3 text-sm text-body"
                    />

                    <p className="text-xs text-muted">
                      Accepted formats: PDF, JPG, PNG. Maximum size: 5 MB.
                    </p>

                    {proofFile && (
                      <p className="text-xs text-green-600">
                        Selected: {proofFile.name}
                      </p>
                    )}

                    {(fileError || fieldErrors.file) && (
                      <p className="text-xs text-red-600">
                        {fileError || fieldErrors.file}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="password"
                    className="block text-sm font-semibold text-heading"
                  >
                    Password <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={currentData.password}
                      onChange={updateField}
                      placeholder="Create password"
                      autoComplete="new-password"
                      className="h-control w-full rounded-lg border border-line bg-surface px-3 pr-16 text-body outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((previous) => !previous)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-link"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <p className="text-xs text-muted">
                    Minimum 8 characters, including a letter and a number.
                  </p>

                  {fieldErrors.password && (
                    <p className="text-xs text-red-600">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="confirmPassword"
                    className="block text-sm font-semibold text-heading"
                  >
                    Confirm Password
                    <span className="text-red-500"> *</span>
                  </label>

                  <div className="relative">
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={currentData.confirmPassword}
                      onChange={updateField}
                      placeholder="Confirm password"
                      autoComplete="new-password"
                      className="h-control w-full rounded-lg border border-line bg-surface px-3 pr-16 text-body outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword((previous) => !previous)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-link"
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  {fieldErrors.confirmPassword && (
                    <p className="text-xs text-red-600">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="h-control w-full rounded-lg bg-primary px-5 font-bold text-primary-fg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Creating Account..." : "Create Account"}
              </button>
            </form>
          )}

          {!role && (
            <p className="mt-6 text-center text-sm text-muted">
              Select an account type to continue registration.
            </p>
          )}

          <div className="mt-7 border-t border-line pt-5 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-link hover:underline"
            >
              Sign In
            </Link>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-muted">
          © {new Date().getFullYear()} AISC OJT Portal. All rights reserved.
        </p>
      </div>
    </main>
  );
}
