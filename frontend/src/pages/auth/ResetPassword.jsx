import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";
import { Button, Card, Input } from "../../components/common";
import Notice from "../../components/common/Notice.jsx";

// OWNER: Junaid
// Route: /reset-password/:token   POST /auth/reset-password { token, newPassword } (one-time token, 30 min).
export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const found = {};
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) found.password = "At least 8 characters with a letter and a number.";
    if (form.confirm !== form.password) found.confirm = "Passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await authService.resetPassword({ token, newPassword: form.password });
      navigate(`${PATHS.AUTH.LOGIN}?reset=1`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <h1 className="mb-1 mt-0">Set a new password</h1>
        <p className="mb-5 mt-0 text-sm text-muted">Choose a password you have not used here before.</p>
        <Notice type="error">{error}</Notice>
        <Input label="New password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} required />
        <Input label="Confirm new password" type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={errors.confirm} required />
        <Button type="submit" icon={KeyRound} loading={busy} className="w-full">Reset password</Button>
        <p className="mb-0 mt-4 text-sm"><Link className="text-link" to={PATHS.AUTH.FORGOT_PASSWORD}>Link expired? Get a new one</Link></p>
      </form>
    </Card>
  );
}
