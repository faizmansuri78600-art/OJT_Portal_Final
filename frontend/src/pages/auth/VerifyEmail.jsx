
// import { useEffect, useRef, useState } from "react";
// import { Link, useParams } from "react-router-dom";
// import { CheckCircle2, MailCheck, RefreshCw } from "lucide-react";

// import { getErrorMessage } from "../../services/api.js";
// import * as authService from "../../services/authService.js";
// import { PATHS } from "../../routes/paths.js";

// import {
//   Button,
//   Card,
//   Input,
//   Loader,
//   ErrorState,
// } from "../../components/common";

// import Notice from "../../components/common/Notice.jsx";

// export default function VerifyEmail() {
//   const { token } = useParams();

//   const lastAttemptedToken = useRef(null);

//   const [state, setState] = useState("loading");
//   const [error, setError] = useState("");
//   const [email, setEmail] = useState("");
//   const [info, setInfo] = useState("");
//   const [resending, setResending] = useState(false);

//   useEffect(() => {
//     if (lastAttemptedToken.current === token) return;

//     lastAttemptedToken.current = token;

//     let active = true;

//     setState("loading");
//     setError("");
//     setInfo("");

//     if (!token || !/^[a-fA-F0-9]{64}$/.test(token)) {
//       setError("The verification link is invalid or incomplete.");
//       setState("error");
//       return;
//     }

//     authService
//       .verifyEmail(token)
//       .then(() => {
//         if (active) {
//           setState("ok");
//         }
//       })
//       .catch((err) => {
//         if (active) {
//           setError(getErrorMessage(err));
//           setState("error");
//         }
//       });

//     return () => {
//       active = false;
//     };
//   }, [token]);

//   const handleResend = async (e) => {
//     e.preventDefault();

//     setInfo("");

//     const normalizedEmail = email.trim().toLowerCase();

//     if (!normalizedEmail) {
//       setInfo("Please enter your registered email address.");
//       return;
//     }

//     const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

//     if (!emailPattern.test(normalizedEmail)) {
//       setInfo("Please enter a valid email address.");
//       return;
//     }

//     setResending(true);

//     try {
//       await authService.resendVerification({
//         email: normalizedEmail,
//       });

//       setInfo(
//         "If the account is waiting for verification, a new verification email has been sent."
//       );
//     } catch (err) {
//       setInfo(getErrorMessage(err));
//     } finally {
//       setResending(false);
//     }
//   };

//   if (state === "loading") {
//     return (
//       <Card>
//         <Loader text="Verifying your email address..." />
//       </Card>
//     );
//   }

//   if (state === "ok") {
//     return (
//       <Card>
//         <div className="flex flex-col items-center gap-4 py-5 text-center">
//           <span className="flex h-20 w-20 items-center justify-center rounded-full bg-tint-green-bg">
//             <CheckCircle2
//               size={48}
//               className="text-success-dot"
//               aria-hidden="true"
//             />
//           </span>

//           <div>
//             <h1 className="m-0 text-h1">Email Verified!</h1>

//             <p className="mb-0 mt-2 text-body">
//               Your email address has been successfully verified.
//               Your account is now active.
//             </p>
//           </div>

//           <Link to={`${PATHS.AUTH.LOGIN}?verified=1`}>
//             <Button icon={MailCheck}>
//               Continue to Login
//             </Button>
//           </Link>
//         </div>
//       </Card>
//     );
//   }

//   return (
//     <Card>
//       <div className="mb-4 text-center">
//         <span className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-tint-blue-bg">
//           <MailCheck
//             size={32}
//             className="text-link"
//             aria-hidden="true"
//           />
//         </span>

//         <h1 className="m-0 text-h1">
//           Email Verification Failed
//         </h1>

//         <p className="mb-0 mt-2 text-sm text-muted">
//           We could not verify your email address.
//         </p>
//       </div>

//       <ErrorState message={error} />

//       <div className="mt-5">
//         <h2 className="mb-2 text-base font-bold text-heading">
//           Request a new verification link
//         </h2>

//         <p className="mb-4 text-sm text-muted">
//           Your verification link may have expired or already been
//           used. Enter your registered email address below.
//         </p>

//         <form onSubmit={handleResend} noValidate>
//           <Input
//             label="Registered Email Address"
//             type="email"
//             placeholder="name@example.com"
//             autoComplete="email"
//             value={email}
//             onChange={(e) => setEmail(e.target.value)}
//             required
//             disabled={resending}
//           />

//           {info && (
//             <Notice type="info">
//               {info}
//             </Notice>
//           )}

//           <Button
//             type="submit"
//             icon={RefreshCw}
//             loading={resending}
//             disabled={resending}
//             className="w-full"
//           >
//             Resend Verification Email
//           </Button>
//         </form>

//         <div className="mt-5 text-center">
//           <Link
//             to={PATHS.AUTH.LOGIN}
//             className="text-sm font-semibold text-link"
//           >
//             Back to Login
//           </Link>
//         </div>
//       </div>
//     </Card>
//   );
// }



import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import * as authService from "../../services/authService.js";
import { Button, Loader, useToast } from "../../components/common/index.js";

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Unable to verify your email. Please try again."
  );
}

function isInvalidToken(error) {
  const status = error?.response?.status;
  const code = String(
    error?.response?.data?.code ||
    error?.response?.data?.errorCode ||
    ""
  ).toUpperCase();

  return (
    status === 400 ||
    status === 404 ||
    status === 410 ||
    code.includes("INVALID_TOKEN") ||
    code.includes("EXPIRED_TOKEN") ||
    code.includes("TOKEN_EXPIRED")
  );
}

export default function VerifyEmail() {
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [status, setStatus] = useState("verifying");
  const [errorMessage, setErrorMessage] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [resending, setResending] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const verify = useCallback(async () => {
    if (!token) {
      setStatus("error");
      setErrorMessage("Verification link is missing or invalid.");
      return;
    }

    setStatus("verifying");
    setErrorMessage("");

    try {
      await authService.verifyEmail(token);

      setStatus("success");
      toast.success("Email verified successfully!");

      navigate("/login", {
        replace: true,
        state: {
          notice: "Your email has been verified. You can now sign in.",
        },
      });
    } catch (error) {
      setStatus("error");
      setErrorMessage(getErrorMessage(error));
    }
  }, [token, navigate, toast]);

  useEffect(() => {
    let active = true;

    const runVerification = async () => {
      if (!token) {
        if (active) {
          setStatus("error");
          setErrorMessage("Verification link is missing or invalid.");
        }
        return;
      }

      if (active) {
        setStatus("verifying");
        setErrorMessage("");
      }

      try {
        await authService.verifyEmail(token);

        if (active) {
          setStatus("success");
          toast.success("Email verified successfully!");

          navigate("/login", {
            replace: true,
            state: {
              notice: "Your email has been verified. You can now sign in.",
            },
          });
        }
      } catch (error) {
        if (active) {
          setStatus("error");
          setErrorMessage(getErrorMessage(error));
        }
      }
    };

    runVerification();

    return () => {
      active = false;
    };
  }, [token, navigate, toast, retryCount]);

  const handleRetry = () => {
    setRetryCount((previous) => previous + 1);
  };

  const handleResend = async (event) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setEmailError("Please enter your email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    setEmailError("");
    setResending(true);

    try {
      await authService.resendVerification({
        email: normalizedEmail,
      });

      toast.success(
        "If the account can be verified, a new link will be sent to your email."
      );

      setEmail("");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="min-h-screen bg-page px-4 py-10 flex items-center justify-center">
      <section className="w-full max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-9">
        <header className="mb-8 text-center">
          <Link
            to="/"
            className="text-sm font-extrabold tracking-widest text-primary"
          >
            AISC OJT PORTAL
          </Link>

          <div className="mx-auto mt-7 flex size-16 items-center justify-center rounded-full bg-primary/10 text-3xl">
            ✉
          </div>

          <h1 className="mt-5 text-2xl font-bold text-heading">
            Email Verification
          </h1>

          <p className="mt-2 text-sm text-muted">
            Verify your email address to activate your account.
          </p>
        </header>

        {status === "verifying" && (
          <div className="py-8 text-center">
            <Loader />

            <p className="mt-5 font-semibold text-heading">
              Verifying your email...
            </p>

            <p className="mt-2 text-sm text-muted">
              Please wait while we confirm your verification link.
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="rounded-xl border border-line bg-page p-6 text-center">
            <div className="text-4xl text-green-600">✓</div>

            <h2 className="mt-3 text-lg font-bold text-heading">
              Email Verified Successfully
            </h2>

            <p className="mt-2 text-sm text-muted">
              Your email address has been verified.
            </p>

            <Link
              to="/login"
              className="mt-6 inline-flex h-control w-full items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-fg"
            >
              Continue to Login
            </Link>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-line bg-page p-5">
              <div className="mb-3 text-3xl text-red-600">
                !
              </div>

              <h2 className="font-bold text-heading">
                Verification Unsuccessful
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted">
                {errorMessage}
              </p>

              <div className="mt-5">
                <Button
                  type="button"
                  onClick={handleRetry}
                  variant="secondary"
                  block
                >
                  Try Again
                </Button>
              </div>
            </div>

            <div className="border-t border-line pt-5">
              <h3 className="font-bold text-heading">
                Request a New Verification Link
              </h3>

              <p className="mt-2 text-sm text-muted">
                Enter your registered email address to request another link.
              </p>

              <form onSubmit={handleResend} className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="verification-email"
                    className="mb-2 block text-sm font-semibold text-heading"
                  >
                    Email Address
                  </label>

                  <input
                    id="verification-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setEmailError("");
                    }}
                    placeholder="Enter your registered email"
                    autoComplete="email"
                    className="h-control w-full rounded-lg border border-line bg-surface px-3 text-body outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />

                  {emailError && (
                    <p className="mt-1 text-xs text-red-600">
                      {emailError}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  block
                  loading={resending}
                  disabled={resending}
                >
                  {resending
                    ? "Sending..."
                    : "Send New Verification Link"}
                </Button>
              </form>
            </div>
          </div>
        )}

        <footer className="mt-8 border-t border-line pt-5 text-center text-sm text-muted">
          Already verified?{" "}
          <Link
            to="/login"
            className="font-bold text-link hover:underline"
          >
            Sign In
          </Link>
        </footer>
      </section>
    </main>
  );
}
