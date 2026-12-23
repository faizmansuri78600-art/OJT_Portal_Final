import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";
import { Button, Card, Input } from "../../components/common";
import Notice from "../../components/common/Notice.jsx";

// OWNER: Junaid
// Route: /forgot-password   POST /auth/forgot-password. The backend answers the same way whether the email exists or not (do not reveal it).
export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError("Enter a valid email."); return; }
    setBusy(true);
    try { await authService.forgotPassword({ email: email.trim() }); setSent(true); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <h1 className="mb-1 mt-0">Forgot password</h1>
        <p className="mb-5 mt-0 text-sm text-muted">We will email you a reset link. It is valid for 30 minutes.</p>
        <Notice type="error">{error}</Notice>
        {sent ? <Notice type="success">If that email has an account, a reset link is on its way.</Notice> : (
          <>
            <Input label="Email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Button type="submit" icon={Mail} loading={busy} className="w-full">Send reset link</Button>
          </>
        )}
        <p className="mb-0 mt-4 text-sm"><Link className="text-link" to={PATHS.AUTH.LOGIN}>Back to login</Link></p>
      </form>
    </Card>
  );
}
