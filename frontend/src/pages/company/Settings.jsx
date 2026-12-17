import { useState } from "react";
import { Moon, Palette, ShieldCheck, Sun, UserCircle } from "lucide-react";
import { Button, Card, DataState, Input, PageHeader, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import useTheme from "../../hooks/useTheme.js";
import { ROLE_LABEL } from "../../routes/navConfig.js";
import { getErrorCode, getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";

// OWNER: Hafsa | Route: /company/settings
// Three cards, same order for every role: Account (read only), Appearance (theme), Security (change password).
// GET /auth/me -> { email, role, profile{ name, designation, company{ companyName, approvalStatus } } }
// POST /auth/change-password { oldPassword, newPassword }  (8 to 72 characters, at least one letter and one number)
function Row({ label, children }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 border-b border-line py-2.5 last:border-b-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="m-0 text-sm font-semibold text-heading">{children || "-"}</dd>
    </div>
  );
}

function PasswordCard() {
  const toast = useToast();
  const [form, setForm] = useState({ oldPassword: "", newPassword: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async () => {
    const e = {};
    if (!form.oldPassword) e.oldPassword = "Enter your current password.";
    const np = form.newPassword;
    if (np.length < 8 || np.length > 72) e.newPassword = "New password must be 8 to 72 characters.";
    else if (!/[A-Za-z]/.test(np) || !/\d/.test(np)) e.newPassword = "New password must contain at least one letter and one number.";
    else if (np === form.oldPassword) e.newPassword = "New password must be different from the current one.";
    if (form.confirm !== np) e.confirm = "The two passwords do not match.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await authService.changePassword({ oldPassword: form.oldPassword, newPassword: np });
      toast.success("Password changed");
      setForm({ oldPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      if (getErrorCode(err) === "WRONG_PASSWORD") setErrors({ oldPassword: getErrorMessage(err) });
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="Security">
      <p className="mt-0 flex items-center gap-2 text-sm text-body"><ShieldCheck size={18} className="text-link" aria-hidden="true" /> Change your password.</p>
      <Input label="Current password" type="password" autoComplete="current-password" required value={form.oldPassword} onChange={set("oldPassword")} error={errors.oldPassword} />
      <Input label="New password" type="password" autoComplete="new-password" required value={form.newPassword} onChange={set("newPassword")} error={errors.newPassword} hint="At least 8 characters with a letter and a number." />
      <Input label="Confirm new password" type="password" autoComplete="new-password" required value={form.confirm} onChange={set("confirm")} error={errors.confirm} />
      <div className="flex justify-end"><Button loading={saving} onClick={submit}>Change password</Button></div>
    </Card>
  );
}

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const me = useFetch(() => authService.me(), []);
  const m = me.data;
  const company = m?.profile?.company;

  return (
    <div>
      <PageHeader title="Settings" subtitle="Your account, appearance and password." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Account">
          <DataState loading={me.loading} error={me.error} onRetry={me.reload} empty={!m}>
            <p className="mt-0 flex items-center gap-2 text-sm text-body"><UserCircle size={18} className="text-link" aria-hidden="true" /> These details are read-only.</p>
            <dl className="m-0">
              <Row label="Name">{m?.profile?.name}</Row>
              <Row label="Email">{m?.email}</Row>
              <Row label="Role">{ROLE_LABEL[m?.role] || m?.role}</Row>
              <Row label="Designation">{m?.profile?.designation}</Row>
              <Row label="Company">{company?.companyName}</Row>
            </dl>
          </DataState>
        </Card>

        <Card title="Appearance">
          <p className="mt-0 flex items-center gap-2 text-sm text-body"><Palette size={18} className="text-link" aria-hidden="true" /> Choose how the portal looks on this device.</p>
          <div className="flex flex-wrap gap-3">
            <Button variant={theme === "light" ? "primary" : "secondary"} icon={Sun} aria-pressed={theme === "light"} onClick={() => setTheme("light")}>Light</Button>
            <Button variant={theme === "dark" ? "primary" : "secondary"} icon={Moon} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>Dark</Button>
          </div>
        </Card>

        <div className="lg:col-span-2"><PasswordCard /></div>
      </div>
    </div>
  );
}
