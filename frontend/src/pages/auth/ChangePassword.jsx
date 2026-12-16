import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";
import useAuth from "../../hooks/useAuth.js";
import { getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";
import { Button, Card, Input, useToast } from "../../components/common";
import Notice from "../../components/common/Notice.jsx";

// OWNER: Junaid
// Route: /change-password   POST /auth/change-password { oldPassword, newPassword }. Also the forced screen when mustChangePassword is true.
// Wrong current password is a 400 (WRONG_PASSWORD): the user stays logged in.
export default function ChangePassword() {
  const { user, updateUser, homePath } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ oldPassword: "", newPassword: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user) return <Navigate to={PATHS.AUTH.LOGIN} replace />;
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const found = {};
    if (!form.oldPassword) found.oldPassword = "Enter your current password.";
    if (form.newPassword.length < 8 || !/[A-Za-z]/.test(form.newPassword) || !/\d/.test(form.newPassword)) found.newPassword = "At least 8 characters with a letter and a number.";
    else if (form.newPassword === form.oldPassword) found.newPassword = "The new password must be different.";
    if (form.confirm !== form.newPassword) found.confirm = "Passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await authService.changePassword({ oldPassword: form.oldPassword, newPassword: form.newPassword });
      updateUser({ mustChangePassword: false });
      toast.success("Password changed.");
      navigate(homePath, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <h1 className="mb-1 mt-0">Change password</h1>
        {user.mustChangePassword && <Notice type="info">You must set a new password before you continue.</Notice>}
        <Notice type="error">{error}</Notice>
        <Input label="Current password" type="password" autoComplete="current-password" value={form.oldPassword} onChange={set("oldPassword")} error={errors.oldPassword} required />
        <Input label="New password" type="password" autoComplete="new-password" value={form.newPassword} onChange={set("newPassword")} error={errors.newPassword} required />
        <Input label="Confirm new password" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} error={errors.confirm} required />
        <Button type="submit" icon={KeyRound} loading={busy} className="w-full">Change password</Button>
      </form>
    </Card>
  );
}
