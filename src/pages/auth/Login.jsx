
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getRoleHomePath, useAuth } from "../../context/auth";
import "../../styles/auth.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const loggedInUser = await login(email, password);
      navigate(getRoleHomePath(loggedInUser.role), { replace: true });
    } catch (err) {
      const data = err.response?.data;
      if (
        data?.code === "EMAIL_OTP_REQUIRED" ||
        data?.code === "EMAIL_NOT_VERIFIED"
      ) {
        if (!data.challengeToken) {
          setError("Could not start email verification. Please try signing in again.");
          return;
        }
        sessionStorage.setItem(
          "emailVerificationChallenge",
          data.challengeToken
        );
        navigate(
          `/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`,
          { replace: true }
        );
        return;
      }
      setError(data?.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Welcome Back</h2>
        <p className="auth-subtitle">Sign in to continue</p>

        {(searchParams.get("registered") === "1" ||
          searchParams.get("verified") === "1") && (
          <div className="info-box" role="status">
            {searchParams.get("registered") === "1"
              ? "Account created. Sign in to verify your email and continue."
              : "Email verified. Sign in to continue."}
          </div>
        )}

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <div style={{ textAlign: "right", marginBottom: 12 }}>
            <Link to="/forgot-password" style={{ fontSize: 13 }}>
              Forgot password?
            </Link>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="auth-footer">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}