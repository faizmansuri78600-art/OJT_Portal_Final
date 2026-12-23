
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, LockKeyhole, Mail, Send } from "lucide-react";

import { getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";
import { Button, Card, Input, Notice } from "../../components/common";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setBusy(true);

    try {
      await authService.forgotPassword({ email: cleanEmail });
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-form-wrap">
      <Card className="auth-form-card">
        <div className="auth-form-illustration">
          <div className="auth-form-icon-circle">
            <LockKeyhole size={72} strokeWidth={1.8} />
            <span className="auth-form-icon-small">
              <Mail size={24} />
            </span>
          </div>
        </div>

        <h1 className="auth-form-title">Forgot Password?</h1>

        <p className="auth-form-description">
          No worries! Enter your registered email address and we’ll send you
          a link to reset your password.
        </p>

        <Notice type="error">{error}</Notice>

        {sent ? (
          <div className="auth-success-panel">
            <Mail size={27} />
            <h3>Check your email</h3>
            <p>
              If that email has an account, a password reset link is on its way.
              Please check your inbox and spam folder.
            </p>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => {
                setSent(false);
                setError("");
              }}
            >
              Try another email
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <Input
              label="Email Address"
              type="email"
              placeholder="Enter your email address"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Button
              type="submit"
              icon={Send}
              loading={busy}
              className="w-full auth-submit-btn"
            >
              Send Reset Link
            </Button>
          </form>
        )}

        <div className="auth-form-bottom">
          <Link to={PATHS.AUTH.LOGIN}>
            <ArrowLeft size={18} />
            Back to Login
          </Link>
        </div>
      </Card>
    </div>
  );
}
