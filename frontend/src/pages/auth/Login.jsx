import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";
import { ROLE_PREFIX } from "../../constants/roles.js";
import { errorMessage } from "../../utils/apiError.js";
import { PATHS } from "../../routes/paths.js";
import Notice from "../../components/common/Notice.jsx";

// OWNER: Junaid
// Route: /login   Minimal working login so the website admin pages can be used. Real design comes with the design system.
export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) { setError("Enter your email and password."); return; }
    setBusy(true);
    try {
      const user = await signIn(email.trim(), password);
      navigate(user.mustChangePassword ? PATHS.AUTH.CHANGE_PASSWORD : `${ROLE_PREFIX[user.role]}/dashboard`, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h1 style={{ marginTop: 0 }}>Login</h1>
      {params.get("expired") && <Notice type="info">Session expired. Please log in again.</Notice>}
      <Notice type="error">{error}</Notice>
      <div className="field">
        <label htmlFor="l-email">Email</label>
        <input id="l-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="l-pass">Password</label>
        <input id="l-pass" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Signing in..." : "Login"}</button>
      <p className="hint"><Link to={PATHS.AUTH.FORGOT_PASSWORD}>Forgot password?</Link></p>
    </form>
  );
}
