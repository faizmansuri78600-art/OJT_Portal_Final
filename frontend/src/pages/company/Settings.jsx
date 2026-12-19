
import { useState } from "react";
import {
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  UserCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  Button,
  Card,
  DataState,
  Input,
  PageHeader,
  useToast,
} from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import useTheme from "../../hooks/useTheme.js";
import { ROLE_LABEL } from "../../routes/navConfig.js";
import { getErrorCode, getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";

// OWNER: Hafsa | Route: /company/settings

function PasswordCard() {
  const toast = useToast();

  const [form, setForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirm: "",
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState({
    oldPassword: false,
    newPassword: false,
    confirm: false,
  });

  const set = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const toggleVisibility = (key) => {
    setVisible((v) => ({ ...v, [key]: !v[key] }));
  };

  const submit = async () => {
    const e = {};

    if (!form.oldPassword) {
      e.oldPassword = "Enter your current password.";
    }

    const np = form.newPassword;

    if (np.length < 8 || np.length > 72) {
      e.newPassword = "New password must be 8 to 72 characters.";
    } else if (!/[A-Za-z]/.test(np) || !/\d/.test(np)) {
      e.newPassword =
        "New password must contain at least one letter and one number.";
    } else if (np === form.oldPassword) {
      e.newPassword =
        "New password must be different from the current one.";
    }

    if (form.confirm !== np) {
      e.confirm = "The two passwords do not match.";
    }

    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);

    try {
      await authService.changePassword({
        oldPassword: form.oldPassword,
        newPassword: np,
      });

      toast.success("Password changed");
      setForm({
        oldPassword: "",
        newPassword: "",
        confirm: "",
      });
    } catch (err) {
      if (getErrorCode(err) === "WRONG_PASSWORD") {
        setErrors({ oldPassword: getErrorMessage(err) });
      }
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const passwordFields = [
    {
      key: "oldPassword",
      label: "Current password",
      autoComplete: "current-password",
    },
    {
      key: "newPassword",
      label: "New password",
      autoComplete: "new-password",
      hint: "At least 8 characters with a letter and a number.",
    },
    {
      key: "confirm",
      label: "Confirm new password",
      autoComplete: "new-password",
    },
  ];

  return (
    <Card title="Security">
      <div className="grid gap-6 lg:grid-cols-[0.8fr_2fr]">
        <div>
          <p className="mt-0 flex items-center gap-2 text-sm text-body">
            <ShieldCheck size={19} className="text-link" />
            Update your account password to keep it secure.
          </p>
        </div>

        <div className="space-y-4">
          {passwordFields.map((field) => (
            <div
              key={field.key}
              className="grid items-start gap-2 sm:grid-cols-[180px_minmax(0,1fr)]"
            >
              <label className="pt-3 text-sm font-semibold text-heading">
                {field.label} <span className="text-red-500">*</span>
              </label>

              <div>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <Input
                      type={visible[field.key] ? "text" : "password"}
                      autoComplete={field.autoComplete}
                      required
                      value={form[field.key]}
                      onChange={set(field.key)}
                      error={errors[field.key]}
                      hint={field.hint}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleVisibility(field.key)}
                    aria-label={
                      visible[field.key] ? "Hide password" : "Show password"
                    }
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-link"
                  >
                    {visible[field.key] ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}

          <div className="flex justify-end pt-2">
            <Button loading={saving} icon={ShieldCheck} onClick={submit}>
              Change Password
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const me = useFetch(() => authService.me(), []);
  const m = me.data;

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Manage your company account, appearance, and security."
      />

      <div className="space-y-5">
        {/* ACCOUNT */}
        <Card>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
            <div className="flex items-center gap-4 lg:w-[260px] lg:shrink-0">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-surface-alt text-link">
                <UserCircle size={30} />
              </div>

              <div>
                <h3 className="m-0 text-lg font-bold text-heading">
                  Account
                </h3>
                <p className="m-0 text-sm text-muted">
                  Read-only account information.
                </p>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <DataState
                loading={me.loading}
                error={me.error}
                onRetry={me.reload}
                empty={!m}
              >
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <p className="mb-2 text-sm font-semibold text-heading">
                      Name
                    </p>
                    <div className="rounded-lg border border-line bg-surface-alt px-3 py-2.5 text-sm text-body">
                      {m?.profile?.name || "-"}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-semibold text-heading">
                      Email
                    </p>
                    <div className="break-all rounded-lg border border-line bg-surface-alt px-3 py-2.5 text-sm text-body">
                      {m?.email || "-"}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-semibold text-heading">
                      Role
                    </p>
                    <div className="rounded-lg border border-line bg-surface-alt px-3 py-2.5 text-sm text-body">
                      {ROLE_LABEL[m?.role] || m?.role || "-"}
                    </div>
                  </div>
                </div>
              </DataState>
            </div>
          </div>
        </Card>

        {/* APPEARANCE */}
        <Card>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
            <div className="flex items-center gap-4 lg:w-[340px] lg:shrink-0">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-surface-alt text-link">
                <Palette size={29} />
              </div>

              <div>
                <h3 className="m-0 text-lg font-bold text-heading">
                  Appearance
                </h3>
                <p className="m-0 text-sm text-muted">
                  Choose your preferred portal theme.
                </p>
              </div>
            </div>

            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <Button
                block
                size="lg"
                variant={theme === "light" ? "primary" : "secondary"}
                icon={Sun}
                aria-pressed={theme === "light"}
                onClick={() => setTheme("light")}
              >
                Light
              </Button>

              <Button
                block
                size="lg"
                variant={theme === "dark" ? "primary" : "secondary"}
                icon={Moon}
                aria-pressed={theme === "dark"}
                onClick={() => setTheme("dark")}
              >
                Dark
              </Button>
            </div>
          </div>
        </Card>

        {/* SECURITY */}
        <PasswordCard />
      </div>
    </div>
  );
}
