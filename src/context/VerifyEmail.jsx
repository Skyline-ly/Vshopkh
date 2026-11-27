import { useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getRoleHomePath, useAuth } from "./auth";
import "../styles/auth.css";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const [email] = useState(searchParams.get("email") || "");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [challengeToken] = useState(
    () => sessionStorage.getItem("emailVerificationChallenge") || ""
  );
  const verificationStarted = useRef(false);
  const navigate = useNavigate();
  const { verifyEmail, resendOtp } = useAuth();

  const verifyCode = async (code) => {
    verificationStarted.current = true;
    setError("");
    setSuccess("");
    setIsVerifying(true);

    try {
      const response = await verifyEmail(
        email.trim().toLowerCase(),
        code,
        challengeToken
      );
      const user = response.data?.user;
      if (user) {
        navigate(getRoleHomePath(user.role), { replace: true });
      } else {
        navigate("/login?verified=1", { replace: true });
      }
    } catch (err) {
      setOtp("");
      setError(err.response?.data?.message || "Verification failed");
      verificationStarted.current = false;
    } finally {
      setIsVerifying(false);
    }
  };

  const handleOtpChange = (event) => {
    const value = event.target.value.replace(/\D/g, "").slice(0, 6);
    setOtp(value);
    setError("");
    setSuccess("");

    if (
      value.length === 6 &&
      challengeToken &&
      !verificationStarted.current
    ) {
      verifyCode(value);
    }
  };

  const handleResend = async () => {
    setError("");
    setSuccess("");
    setResending(true);

    try {
      await resendOtp(email.trim().toLowerCase(), challengeToken);
      setOtp("");
      setSuccess("A new OTP was sent to your email.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not resend OTP");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Verify Email</h2>
        <p className="auth-subtitle">
          Enter the 6-digit code sent to your email. We’ll verify it
          automatically.
        </p>

        {error && <div className="error-box" role="alert">{error}</div>}
        {success && <div className="info-box" role="status">{success}</div>}

        {!challengeToken ? (
          <div className="info-box" role="status">
            Sign in with your email and password to start verification.
            <div className="auth-verification-link">
              <Link to="/login">Go to login</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="form-group">
              <label htmlFor="verification-email">Email</label>
              <input
                id="verification-email"
                type="email"
                value={email}
                readOnly
              />
            </div>

            <div className="form-group">
              <label htmlFor="verification-otp">OTP Code</label>
              <input
                id="verification-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={handleOtpChange}
                placeholder="123456"
                disabled={isVerifying}
                aria-describedby="verification-status"
              />
            </div>

            <div id="verification-status" className="auth-verification-status">
              {isVerifying && (
                <span role="status">
                  <span className="auth-inline-spinner" aria-hidden="true" />
                  Checking code and signing you in…
                </span>
              )}
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: 10, background: "#64748b" }}
              onClick={handleResend}
              disabled={resending || isVerifying || !email}
            >
              {resending ? "Sending…" : "Resend OTP"}
            </button>
          </>
        )}

        <p className="auth-footer">
          <Link to="/login">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}
