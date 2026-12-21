
import { useState } from "react";
import {
  UserRound,
  ShieldCheck,
  Sun,
  Moon,
  Save,
  Eye,
  EyeOff,
} from "lucide-react";

import {
  PageHeader,
  Card,
  Input,
  Button,
  DataState,
  useToast,
} from "../../components/common/index.js";

import useFetch from "../../hooks/useFetch.js";
import useTheme from "../../hooks/useTheme.js";

import * as authService from "../../services/authService.js";
import { getErrorMessage } from "../../services/api.js";

export default function Settings() {
  const toast = useToast();
  const { theme, setTheme } = useTheme();

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => authService.me());

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const user = data?.user ?? data?.data?.user ?? data;
  const profile = user?.profile ?? {};

  const name = user?.name || "—";
  const email = user?.email || "—";

  const rollNumber =
    profile?.rollNumber ||
    profile?.rollNo ||
    "—";

  const role = user?.role || "Student";

  const validatePassword = () => {
    const nextErrors = {};

    if (!oldPassword) {
      nextErrors.oldPassword = "Current password is required.";
    }

    if (!newPassword) {
      nextErrors.newPassword = "New password is required.";
    } else if (newPassword.length < 8) {
      nextErrors.newPassword =
        "Password must contain at least 8 characters.";
    } else if (
      !/[A-Za-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      nextErrors.newPassword =
        "Password must contain at least one letter and one number.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword =
        "Please confirm your new password.";
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (oldPassword && newPassword && oldPassword === newPassword) {
      nextErrors.newPassword =
        "New password must be different from current password.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();

    if (!validatePassword()) return;

    setSaving(true);

    try {
      await authService.changePassword({
        oldPassword,
        newPassword,
      });

      toast.success("Password changed successfully.");

      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setErrors({});
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const updatePasswordField = (field, value) => {
    if (field === "oldPassword") setOldPassword(value);
    if (field === "newPassword") setNewPassword(value);
    if (field === "confirmPassword") setConfirmPassword(value);

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Settings"
        subtitle="Manage your profile, account, preferences and security."
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!data}
        emptyIcon={UserRound}
        emptyTitle="Account information unavailable"
        emptyText="Unable to load your account information."
      >
        <>
          {/* Account Settings */}
          <Card>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-alt text-link">
                <UserRound size={24} />
              </div>

              <div>
                <h2 className="m-0 text-xl font-bold text-heading">
                  Account Settings
                </h2>
                <p className="m-0 text-sm text-muted">
                  Your personal account information.
                </p>
              </div>
            </div>

            <div className="mb-5 flex flex-wrap items-center gap-4 rounded-xl border border-line bg-surface-alt p-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface text-link">
                <UserRound size={36} />
              </div>

              <div>
                <h3 className="m-0 text-lg font-bold text-heading">
                  {name}
                </h3>
                <p className="mb-0 mt-1 text-sm text-muted">
                  {rollNumber}
                </p>
                <p className="mb-0 mt-1 text-sm text-body">
                  {role}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full Name" value={name} disabled />
              <Input label="Email Address" value={email} disabled />
              <Input label="Roll Number" value={rollNumber} disabled />
              <Input label="Account Role" value={role} disabled />
            </div>

            <p className="mb-0 mt-4 text-xs text-muted">
              Account details are managed by the college administration.
              Contact the administrator if any information needs correction.
            </p>
          </Card>

          {/* Appearance Settings */}
          <Card>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-alt text-link">
                <Sun size={24} />
              </div>

              <div>
                <h2 className="m-0 text-xl font-bold text-heading">
                  Appearance
                </h2>
                <p className="m-0 text-sm text-muted">
                  Customize how your student portal looks.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTheme("light")}
                aria-pressed={theme === "light"}
                className={[
                  "flex items-center gap-4 rounded-xl border p-4 text-left transition-colors",
                  theme === "light"
                    ? "border-primary bg-surface-alt"
                    : "border-line bg-surface hover:bg-surface-alt",
                ].join(" ")}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-alt text-heading">
                  <Sun size={26} />
                </div>

                <div className="flex-1">
                  <p className="m-0 font-bold text-heading">Light Mode</p>
                  <p className="m-0 mt-1 text-xs text-muted">
                    Use light appearance
                  </p>
                </div>

                {theme === "light" && (
                  <span className="text-sm font-semibold text-link">
                    Selected
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setTheme("dark")}
                aria-pressed={theme === "dark"}
                className={[
                  "flex items-center gap-4 rounded-xl border p-4 text-left transition-colors",
                  theme === "dark"
                    ? "border-primary bg-surface-alt"
                    : "border-line bg-surface hover:bg-surface-alt",
                ].join(" ")}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-alt text-heading">
                  <Moon size={26} />
                </div>

                <div className="flex-1">
                  <p className="m-0 font-bold text-heading">Dark Mode</p>
                  <p className="m-0 mt-1 text-xs text-muted">
                    Use dark appearance
                  </p>
                </div>

                {theme === "dark" && (
                  <span className="text-sm font-semibold text-link">
                    Selected
                  </span>
                )}
              </button>
            </div>
          </Card>

          {/* Security Settings */}
          <Card>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-alt text-link">
                <ShieldCheck size={24} />
              </div>

              <div>
                <h2 className="m-0 text-xl font-bold text-heading">
                  Security & Password
                </h2>
                <p className="m-0 text-sm text-muted">
                  Change your account password securely.
                </p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="grid gap-4">
              <div>
                <Input
                  label="Current Password"
                  type={showOldPassword ? "text" : "password"}
                  value={oldPassword}
                  onChange={(event) =>
                    updatePasswordField("oldPassword", event.target.value)
                  }
                  placeholder="Enter your current password"
                  disabled={saving}
                  error={errors.oldPassword}
                />

                <button
                  type="button"
                  onClick={() => setShowOldPassword((value) => !value)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-link"
                >
                  {showOldPassword ? (
                    <>
                      <EyeOff size={14} />
                      Hide password
                    </>
                  ) : (
                    <>
                      <Eye size={14} />
                      Show password
                    </>
                  )}
                </button>
              </div>

              <div>
                <Input
                  label="New Password"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(event) =>
                    updatePasswordField("newPassword", event.target.value)
                  }
                  placeholder="Enter your new password"
                  disabled={saving}
                  error={errors.newPassword}
                />

                <button
                  type="button"
                  onClick={() => setShowNewPassword((value) => !value)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-link"
                >
                  {showNewPassword ? (
                    <>
                      <EyeOff size={14} />
                      Hide password
                    </>
                  ) : (
                    <>
                      <Eye size={14} />
                      Show password
                    </>
                  )}
                </button>
              </div>

              <div>
                <Input
                  label="Confirm New Password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) =>
                    updatePasswordField("confirmPassword", event.target.value)
                  }
                  placeholder="Confirm your new password"
                  disabled={saving}
                  error={errors.confirmPassword}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword((value) => !value)
                  }
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-link"
                >
                  {showConfirmPassword ? (
                    <>
                      <EyeOff size={14} />
                      Hide password
                    </>
                  ) : (
                    <>
                      <Eye size={14} />
                      Show password
                    </>
                  )}
                </button>
              </div>

              <div className="rounded-lg border border-line bg-surface-alt p-4">
                <p className="m-0 font-semibold text-heading">
                  Password Requirements
                </p>

                <ul className="mb-0 mt-2 space-y-1 pl-5 text-sm text-body">
                  <li>Minimum 8 characters.</li>
                  <li>At least one alphabet letter.</li>
                  <li>At least one number.</li>
                  <li>New password must differ from current password.</li>
                </ul>
              </div>

              <div className="flex justify-end border-t border-line pt-4">
                <Button
                  type="submit"
                  icon={Save}
                  loading={saving}
                  disabled={saving}
                >
                  Change Password
                </Button>
              </div>
            </form>
          </Card>
        </>
      </DataState>
    </div>
  );
}
