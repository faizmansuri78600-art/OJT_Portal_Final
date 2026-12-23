
import { useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  Award,
  BarChart3,
  Briefcase,
  Building2,
  ClipboardCheck,
  Eye,
  EyeOff,
  GraduationCap,
  Home,
  Lock,
  LogIn,
  Mail,
} from "lucide-react";

import useAuth from "../../hooks/useAuth.js";
import { ROLE_PREFIX } from "../../constants/roles.js";
import { getErrorMessage, getErrorCode } from "../../services/api.js";
import * as authService from "../../services/authService.js";
import { PATHS } from "../../routes/paths.js";

import { Button } from "../../components/common";
import Notice from "../../components/common/Notice.jsx";
import { LogoMark } from "../../components/layout/Logo.jsx";

import campus from "../../assets/login-campus.jpg";

// OWNER: Junaid
// Route: /login
// API: POST /auth/login
// Remember me stores email only, never password or token.

const PORTAL_NAME = "AISC OJT Portal";
const COLLEGE_NAME = "Abeda Inamdar Senior College";
const DEPARTMENT = "Department of BCA Science";

const REMEMBER_KEY = "rememberedEmail";

const readRemembered = () => {
  try {
    return localStorage.getItem(REMEMBER_KEY) || "";
  } catch {
    return "";
  }
};

const FEATURES = [
  { icon: Briefcase, label: "Discover Opportunities" },
  { icon: ClipboardCheck, label: "Apply & Track" },
  { icon: BarChart3, label: "Manage OJT Activities" },
  { icon: Award, label: "Get Certified" },
];

function getLoginDestination(user, location) {
  if (user?.mustChangePassword) {
    return PATHS.AUTH.CHANGE_PASSWORD;
  }

  const requestedPath = location.state?.from;

  if (typeof requestedPath === "string" && requestedPath.startsWith("/")) {
    return requestedPath;
  }

  if (
    requestedPath &&
    typeof requestedPath.pathname === "string" &&
    requestedPath.pathname.startsWith("/")
  ) {
    return (
      requestedPath.pathname +
      (requestedPath.search || "") +
      (requestedPath.hash || "")
    );
  }

  const rolePrefix = ROLE_PREFIX[user?.role];

  return rolePrefix
    ? `${rolePrefix}/dashboard`
    : PATHS.PUBLIC.HOME;
}

export default function Login() {
  const { signIn } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  const [email, setEmail] = useState(readRemembered);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(Boolean(readRemembered()));

  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();

    setError("");
    setInfo("");
    setNeedsVerify(false);

    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      setError("Enter your email and password.");
      return;
    }

    setBusy(true);

    try {
      const user = await signIn(cleanEmail, password);

      // Remember only the email address.
      try {
        if (remember) {
          localStorage.setItem(REMEMBER_KEY, cleanEmail);
        } else {
          localStorage.removeItem(REMEMBER_KEY);
        }
      } catch {
        // Ignore blocked browser storage.
      }

      const destination = getLoginDestination(user, location);

      navigate(destination, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setNeedsVerify(
        getErrorCode(err) === "EMAIL_NOT_VERIFIED"
      );
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError("Enter your registered email address first.");
      return;
    }

    setError("");
    setInfo("");
    setResending(true);

    try {
      await authService.resendVerification({
        email: cleanEmail,
      });

      setInfo(
        "If the account exists, a new verification email was sent."
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-page">

      {/* Left brand panel */}
      <aside className="relative hidden flex-1 flex-col overflow-hidden bg-navy-950 text-white lg:flex">

        <div
          className="absolute inset-0 bg-gradient-to-b from-navy-800 via-navy-900 to-navy-950"
          aria-hidden="true"
        />

        <img
          src={campus}
          alt=""
          className="absolute inset-x-0 top-[38%] h-[47%] w-full object-cover object-center"
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)",
          }}
        />

        <div className="relative flex items-center gap-4 bg-navy-950/40 px-8 py-4 backdrop-blur-sm">
          <LogoMark size={52} />

          <span className="leading-tight">
            <span className="block text-lg font-bold">
              {COLLEGE_NAME}
            </span>

            <span className="block text-sm text-on-dark">
              {DEPARTMENT}
            </span>
          </span>
        </div>

        <div className="relative px-10 pt-12 text-center">
          <h1 className="m-0 mx-auto max-w-lg text-balance text-4xl font-extrabold leading-tight text-white">
            Your OJT journey, start to finish
          </h1>

          <span
            className="mx-auto mb-4 mt-5 block h-1 w-16 rounded-pill bg-cyan-300"
            aria-hidden="true"
          />

          <p className="m-0 mx-auto max-w-md text-lg leading-snug text-on-dark">
            Find opportunities, log your training and get certified,
            all in one place.
          </p>
        </div>

        <ul className="relative m-0 mt-auto grid list-none grid-cols-4 gap-2 p-0 px-8 pb-10 pt-6 text-center lg:pr-24">
          {FEATURES.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex flex-col items-center gap-3 px-1 text-sm font-medium leading-snug"
            >
              <span className="grid h-14 w-14 place-items-center rounded-full bg-navy-950/30 ring-1 ring-white/25">
                <Icon size={26} aria-hidden="true" />
              </span>

              {label}
            </li>
          ))}
        </ul>
      </aside>

      {/* Right login section */}
      <main className="relative flex flex-1 items-center justify-center bg-page px-5 py-16 lg:-ml-16 lg:rounded-l-[4rem] lg:border-l-[6px] lg:border-cyan-400/70">

        <Link
          to={PATHS.PUBLIC.HOME}
          className="btn btn-sm btn-secondary absolute right-5 top-5 !border-[1.5px] !border-solid !border-link no-underline hover:no-underline"
        >
          <Home size={16} aria-hidden="true" />
          Back to Home
        </Link>

        <div className="w-full max-w-md pt-6 lg:pt-0">

          {/* Mobile brand */}
          <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
            <LogoMark size={48} />

            <span className="text-xl font-extrabold text-heading">
              {PORTAL_NAME}
            </span>
          </div>

          {/* Login card */}
          <div className="rounded-lg border border-line bg-surface p-7 shadow-card sm:p-9">

            <div className="mb-6">
              <h2 className="m-0 text-h1">
                Welcome back
              </h2>

              <p className="mb-0 mt-1.5 text-sm text-muted">
                Login with your registered email to continue.
              </p>
            </div>

            <form onSubmit={submit} noValidate>

              {params.get("expired") && (
                <Notice type="info">
                  Your session expired. Please log in again.
                </Notice>
              )}

              {params.get("verified") && (
                <Notice type="success">
                  Email verified. You can log in now.
                </Notice>
              )}

              {params.get("reset") && (
                <Notice type="success">
                  Password changed. Log in with your new password.
                </Notice>
              )}

              <Notice type="error">
                {error}
              </Notice>

              <Notice type="success">
                {info}
              </Notice>

              {/* Email */}
              <label htmlFor="login-email" className="label">
                Email address
              </label>

              <span className="relative mb-4 block">
                <Mail
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />

                <input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  placeholder="name@example.com"
                  className="input !border !border-solid !border-muted/40 pl-11"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </span>

              {/* Password */}
              <label htmlFor="login-password" className="label">
                Password
              </label>

              <span className="relative mb-4 block">
                <Lock
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />

                <input
                  id="login-password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="input !border !border-solid !border-muted/40 px-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShow((current) => !current)}
                  aria-label={show ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:text-heading"
                >
                  {show ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </span>

              {/* Remember me and Forgot password */}
              <div className="mb-6 flex items-center justify-between gap-3 text-sm">

                <label className="flex cursor-pointer items-center gap-2 text-body">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 accent-brand-500"
                  />

                  Remember me
                </label>

                <Link
                  className="font-semibold text-link"
                  to={PATHS.AUTH.FORGOT_PASSWORD}
                >
                  Forgot password?
                </Link>
              </div>

              {/* Login button */}
              <Button
                type="submit"
                icon={LogIn}
                loading={busy}
                disabled={busy}
                className="w-full"
              >
                Login
              </Button>

              {/* Resend verification */}
              {needsVerify && (
                <Button
                  type="button"
                  variant="secondary"
                  loading={resending}
                  disabled={resending}
                  className="mt-3 w-full"
                  onClick={resend}
                >
                  Resend verification email
                </Button>
              )}
            </form>
          </div>

          {/* Registration links */}
          <div className="my-6 flex items-center gap-4 text-sm text-muted">
            <span className="h-px flex-1 bg-line" />
            New to the portal?
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">

            <Link
              to={`${PATHS.AUTH.REGISTER}?role=student`}
              className="card-hover flex items-center gap-3 rounded-lg border border-line bg-tint-blue-bg p-3 no-underline hover:no-underline"
            >
              <span className="grid h-11 w-11 flex-none place-items-center rounded-md bg-tint-blue-chip text-tint-blue-icon">
                <GraduationCap size={24} aria-hidden="true" />
              </span>

              <span className="leading-tight">
                <span className="block text-sm font-bold text-heading">
                  Student
                </span>

                <span className="block text-caption text-muted">
                  Create an account
                </span>
              </span>
            </Link>

            <Link
              to={`${PATHS.AUTH.REGISTER}?role=company`}
              className="card-hover flex items-center gap-3 rounded-lg border border-line bg-tint-green-bg p-3 no-underline hover:no-underline"
            >
              <span className="grid h-11 w-11 flex-none place-items-center rounded-md bg-tint-green-chip text-tint-green-icon">
                <Building2 size={24} aria-hidden="true" />
              </span>

              <span className="leading-tight">
                <span className="block text-sm font-bold text-heading">
                  Company
                </span>

                <span className="block text-caption text-muted">
                  Register your company
                </span>
              </span>
            </Link>

          </div>
        </div>
      </main>
    </div>
  );
}




// import { useState } from "react";
// import {
//   Link,
//   useLocation,
//   useNavigate,
//   useSearchParams,
// } from "react-router-dom";

// import {
//   Eye,
//   EyeOff,
//   LockKeyhole,
//   Mail,
//   LogIn,
//   ShieldCheck,
//   ArrowLeft,
// } from "lucide-react";

// import useAuth from "../../hooks/useAuth.js";
// import { ROLE_PREFIX } from "../../constants/roles.js";
// import { PATHS } from "../../routes/paths.js";
// import {
//   getErrorMessage,
//   getErrorCode,
//   getErrorStatus,
// } from "../../services/api.js";
// import * as authService from "../../services/authService.js";

// import {
//   Button,
//   Notice,
//   useToast,
// } from "../../components/common";

// const REMEMBER_KEY = "rememberedEmail";

// function readRememberedEmail() {
//   try {
//     return localStorage.getItem(REMEMBER_KEY) || "";
//   } catch {
//     return "";
//   }
// }

// function getLoginDestination(user, location) {
//   if (user?.mustChangePassword) {
//     return PATHS.AUTH.CHANGE_PASSWORD;
//   }

//   const requestedPath = location.state?.from;

//   if (
//     typeof requestedPath === "string" &&
//     requestedPath.startsWith("/") &&
//     !requestedPath.startsWith("//")
//   ) {
//     return requestedPath;
//   }

//   if (
//     requestedPath &&
//     typeof requestedPath.pathname === "string" &&
//     requestedPath.pathname.startsWith("/") &&
//     !requestedPath.pathname.startsWith("//")
//   ) {
//     return (
//       requestedPath.pathname +
//       (requestedPath.search || "") +
//       (requestedPath.hash || "")
//     );
//   }

//   const rolePrefix = ROLE_PREFIX[user?.role];

//   return rolePrefix
//     ? `${rolePrefix}/dashboard`
//     : PATHS.PUBLIC.HOME;
// }

// function getLoginError(err) {
//   const code = getErrorCode(err);
//   const status = getErrorStatus(err);

//   if (code === "EMAIL_NOT_VERIFIED") {
//     return "Your email is not verified. Please verify your email to continue.";
//   }

//   if (
//     code === "ACCOUNT_SUSPENDED" ||
//     code === "USER_SUSPENDED" ||
//     code === "ACCOUNT_DISABLED"
//   ) {
//     return "Your account is suspended. Please contact the college administrator.";
//   }

//   if (status === 429) {
//     return "Too many login attempts. Please wait and try again later.";
//   }

//   if (status === 400 || status === 401) {
//     return "Invalid email or password.";
//   }

//   if (status === 403) {
//     return "Your account does not currently have permission to log in.";
//   }

//   return getErrorMessage(
//     err,
//     "Unable to log in. Please try again."
//   );
// }

// export default function Login() {
//   const { signIn } = useAuth();

//   const navigate = useNavigate();
//   const location = useLocation();
//   const [params] = useSearchParams();

//   const toast = useToast();

//   const [email, setEmail] = useState(readRememberedEmail);
//   const [password, setPassword] = useState("");
//   const [remember, setRemember] = useState(
//     Boolean(readRememberedEmail())
//   );

//   const [showPassword, setShowPassword] = useState(false);
//   const [busy, setBusy] = useState(false);
//   const [resending, setResending] = useState(false);

//   const [error, setError] = useState("");
//   const [info, setInfo] = useState("");
//   const [needsVerify, setNeedsVerify] = useState(false);

//   const handleLogin = async (event) => {
//     event.preventDefault();

//     setError("");
//     setInfo("");
//     setNeedsVerify(false);

//     const cleanEmail = email.trim().toLowerCase();

//     if (!cleanEmail || !password) {
//       setError("Please enter your email address and password.");
//       return;
//     }

//     setBusy(true);

//     try {
//       const user = await signIn(cleanEmail, password);

//       // Remember email only. Never store password or token here.
//       try {
//         if (remember) {
//           localStorage.setItem(REMEMBER_KEY, cleanEmail);
//         } else {
//           localStorage.removeItem(REMEMBER_KEY);
//         }
//       } catch {
//         // Login should still work when browser storage is unavailable.
//       }

//       const destination = getLoginDestination(user, location);

//       navigate(destination, { replace: true });
//     } catch (err) {
//       const message = getLoginError(err);

//       setError(message);
//       setNeedsVerify(
//         getErrorCode(err) === "EMAIL_NOT_VERIFIED"
//       );

//       toast?.error(message);
//     } finally {
//       setBusy(false);
//     }
//   };

//   const handleResendVerification = async () => {
//     const cleanEmail = email.trim().toLowerCase();

//     if (!cleanEmail) {
//       setError("Enter your registered email address first.");
//       return;
//     }

//     setError("");
//     setInfo("");
//     setResending(true);

//     try {
//       await authService.resendVerification({
//         email: cleanEmail,
//       });

//       const message =
//         "If the account exists, a new verification email has been sent.";

//       setInfo(message);
//       setNeedsVerify(false);
//       toast?.success(message);
//     } catch (err) {
//       const message = getErrorMessage(err);
//       setError(message);
//       toast?.error(message);
//     } finally {
//       setResending(false);
//     }
//   };

//   return (
//     <section className="auth-form-wrap px-1 py-4 sm:px-4">
//       <div className="auth-form-card mx-auto max-w-lg border border-line bg-surface">

//         {/* Login heading */}
//         <div className="mb-7 text-center">

//           <div className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-surface-alt text-link">
//             <ShieldCheck size={48} strokeWidth={1.7} />
//           </div>

//           <h1 className="auth-form-title text-heading">
//             Welcome Back
//           </h1>

//           <p className="mt-2 text-sm text-muted">
//             Login to access your AISC OJT Portal account.
//           </p>
//         </div>

//         {/* Query parameter messages */}
//         {params.get("expired") && (
//           <Notice type="info">
//             Your session has expired. Please log in again.
//           </Notice>
//         )}

//         {params.get("verified") && (
//           <Notice type="success">
//             Your email has been verified successfully. You can log in now.
//           </Notice>
//         )}

//         {params.get("reset") && (
//           <Notice type="success">
//             Your password has been changed. Please log in with your new password.
//           </Notice>
//         )}

//         {error && (
//           <div className="mb-4">
//             <Notice type="error">{error}</Notice>
//           </div>
//         )}

//         {info && (
//           <div className="mb-4">
//             <Notice type="success">{info}</Notice>
//           </div>
//         )}

//         <form onSubmit={handleLogin} noValidate>

//           {/* Email */}
//           <div className="mb-5">
//             <label
//               htmlFor="login-email"
//               className="label"
//             >
//               Email Address <span className="text-danger-dot">*</span>
//             </label>

//             <div className="relative">
//               <Mail
//                 size={19}
//                 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
//                 aria-hidden="true"
//               />

//               <input
//                 id="login-email"
//                 name="email"
//                 type="email"
//                 autoComplete="username"
//                 placeholder="Enter your email address"
//                 className="input pl-11"
//                 value={email}
//                 onChange={(event) => {
//                   setEmail(event.target.value);
//                   setError("");
//                 }}
//                 required
//                 disabled={busy}
//               />
//             </div>
//           </div>

//           {/* Password */}
//           <div className="mb-4">
//             <label
//               htmlFor="login-password"
//               className="label"
//             >
//               Password <span className="text-danger-dot">*</span>
//             </label>

//             <div className="relative">
//               <LockKeyhole
//                 size={19}
//                 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
//                 aria-hidden="true"
//               />

//               <input
//                 id="login-password"
//                 name="password"
//                 type={showPassword ? "text" : "password"}
//                 autoComplete="current-password"
//                 placeholder="Enter your password"
//                 className="input px-11"
//                 value={password}
//                 onChange={(event) => {
//                   setPassword(event.target.value);
//                   setError("");
//                 }}
//                 required
//                 disabled={busy}
//               />

//               <button
//                 type="button"
//                 onClick={() => setShowPassword((value) => !value)}
//                 className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-muted hover:bg-surface-alt hover:text-heading"
//                 aria-label={
//                   showPassword ? "Hide password" : "Show password"
//                 }
//               >
//                 {showPassword ? (
//                   <EyeOff size={19} />
//                 ) : (
//                   <Eye size={19} />
//                 )}
//               </button>
//             </div>
//           </div>

//           {/* Remember and forgot password */}
//           <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

//             <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
//               <input
//                 type="checkbox"
//                 checked={remember}
//                 onChange={(event) =>
//                   setRemember(event.target.checked)
//                 }
//                 disabled={busy}
//                 className="h-4 w-4 accent-brand-500"
//               />

//               Remember me
//             </label>

//             <Link
//               to={PATHS.AUTH.FORGOT_PASSWORD}
//               className="text-sm font-semibold text-link hover:underline"
//             >
//               Forgot Password?
//             </Link>
//           </div>

//           {/* Submit */}
//           <Button
//             type="submit"
//             icon={LogIn}
//             loading={busy}
//             disabled={busy || resending}
//             className="auth-submit-btn w-full"
//           >
//             {busy ? "Logging in..." : "Login"}
//           </Button>

//           {/* Email verification */}
//           {needsVerify && (
//             <div className="mt-4">
//               <Button
//                 type="button"
//                 variant="secondary"
//                 loading={resending}
//                 disabled={resending || busy}
//                 className="w-full"
//                 onClick={handleResendVerification}
//               >
//                 Resend Verification Email
//               </Button>
//             </div>
//           )}
//         </form>

//         {/* Register */}
//         <div className="mt-7 border-t border-line pt-5 text-center">

//           <p className="mb-3 text-sm text-muted">
//             Don't have an account yet?
//           </p>

//           <Link
//             to={PATHS.AUTH.REGISTER}
//             className="font-semibold text-link hover:underline"
//           >
//             Create New Account
//           </Link>
//         </div>

//         {/* Back to home */}
//         <div className="mt-5 text-center">
//           <Link
//             to={PATHS.PUBLIC.HOME}
//             className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-link"
//           >
//             <ArrowLeft size={16} />
//             Back to Home
//           </Link>
//         </div>

//       </div>
//     </section>
//   );
// }
