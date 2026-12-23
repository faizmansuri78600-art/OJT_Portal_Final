
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  RefreshCw,
} from "lucide-react";

import { getErrorMessage } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";
import { Button, Card, Input, Notice } from "../../components/common";

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const rules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const nextErrors = {};

    if (!token) {
      setError("Invalid or missing password reset link.");
      return;
    }

    if (!rules.length || !rules.uppercase || !rules.lowercase || !rules.number) {
      nextErrors.password =
        "Password must meet all the requirements shown below.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your new password.";
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);

    try {
      await authService.resetPassword({
        token,
        newPassword: password,
      });

      navigate(`${PATHS.AUTH.LOGIN}?reset=1`, { replace: true });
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
              <RefreshCw size={23} />
            </span>
          </div>
        </div>

        <h1 className="auth-form-title">Reset Password</h1>

        <p className="auth-form-description">
          Create a new password for your account.
        </p>

        <Notice type="error">{error}</Notice>

        <form onSubmit={submit} noValidate>
          <div className="auth-password-field">
            <Input
              label="New Password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />
            <button
              type="button"
              className="auth-password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <div className="auth-password-field">
            <Input
              label="Confirm New Password"
              type={showConfirm ? "text" : "password"}
              placeholder="Confirm new password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirmPassword}
              required
            />
            <button
              type="button"
              className="auth-password-toggle"
              aria-label={showConfirm ? "Hide password" : "Show password"}
              onClick={() => setShowConfirm((value) => !value)}
            >
              {showConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <div className="password-rules">
            <p className="password-rules-title">
              <KeyRound size={17} />
              Password must:
            </p>

            {[
              [rules.length, "Be at least 8 characters long"],
              [rules.uppercase, "Include an uppercase letter (A–Z)"],
              [rules.lowercase, "Include a lowercase letter (a–z)"],
              [rules.number, "Include a number (0–9)"],
            ].map(([valid, label]) => (
              <div className="password-rule" key={label}>
                <Check
                  size={16}
                  className={valid ? "text-success-text" : "text-muted"}
                />
                <span className={valid ? "text-success-text" : ""}>
                  {label}
                </span>
              </div>
            ))}
          </div>

          <Button
            type="submit"
            icon={RefreshCw}
            loading={busy}
            className="w-full auth-submit-btn"
          >
            Reset Password
          </Button>
        </form>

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
