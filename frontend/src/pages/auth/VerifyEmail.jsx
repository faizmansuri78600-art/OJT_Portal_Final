import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";
import { Button, Card, Input, Loader, ErrorState } from "../../components/common";
import Notice from "../../components/common/Notice.jsx";

// OWNER: Junaid
// Route: /verify-email/:token   GET /auth/verify-email/:token (the token works once; React StrictMode would call it twice, so a ref guards it).
export default function VerifyEmail() {
  const { token } = useParams();
  const [state, setState] = useState("loading"); // loading | ok | error
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [info, setInfo] = useState("");
  const called = useRef(false);

  useEffect(() => {
    if (called.current) return;
    called.current = true;
    authService.verifyEmail(token)
      .then(() => setState("ok"))
      .catch((err) => { setError(getErrorMessage(err)); setState("error"); });
  }, [token]);

  const resend = async (e) => {
    e.preventDefault();
    setInfo("");
    try { await authService.resendVerification({ email: email.trim() }); setInfo("If the account is waiting for verification, a new email was sent."); }
    catch (err) { setInfo(getErrorMessage(err)); }
  };

  if (state === "loading") return <Card><Loader text="Verifying your email..." /></Card>;
  if (state === "ok") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 size={48} className="text-success-dot" aria-hidden="true" />
          <h1 className="m-0">Email verified</h1>
          <p className="m-0 text-body">Your account is active.</p>
          <Link to={`${PATHS.AUTH.LOGIN}?verified=1`}><Button>Go to login</Button></Link>
        </div>
      </Card>
    );
  }
  return (
    <Card>
      <ErrorState message={error} />
      <form onSubmit={resend} className="mt-4" noValidate>
        <p className="mt-0 text-sm text-muted">The link may be expired or already used. Enter your email to get a new one.</p>
        <Notice type="info">{info}</Notice>
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" variant="secondary" className="w-full">Resend verification email</Button>
      </form>
    </Card>
  );
}
