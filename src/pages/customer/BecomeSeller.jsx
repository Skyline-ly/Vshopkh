import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import "../../styles/sellerFlow.css";

const USER_BASE = "/user"; // Change to "/user" if your server.js mounts /api/user

export default function BecomeSeller() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [reportFile, setReportFile] = useState(null);
  const [reportPreview, setReportPreview] = useState("");

  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Sync latest status from GET /users/me
  const syncMyProfile = async () => {
    setCheckingStatus(true);
    setError("");
    try {
      const res = await api.get(`${USER_BASE}/me`);
      const freshUser = res.data.data;

      // If admin approved them while they were logged in as customer, refresh JWT!
      if (freshUser.role === "seller") {
        const refreshRes = await api.post("/auth/refresh");
        localStorage.setItem("accessToken", refreshRes.data.data.accessToken);
      }

      const updatedUser = {
        ...user,
        role: freshUser.role,
        sellerStatus: freshUser.sellerStatus,
      };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);

      if (freshUser.role === "seller") {
        navigate("/seller/dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to refresh account status");
    } finally {
      setCheckingStatus(false);
    }
  };

  useEffect(() => {
    syncMyProfile();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReportFile(file);
    setReportPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!reportFile) {
      return setError("Please upload your business report / ID document image.");
    }

    const formData = new FormData();
    formData.append("businessName", businessName.trim());
    formData.append("businessAddress", businessAddress.trim());
    formData.append("businessPhone", businessPhone.trim());
    formData.append("report", reportFile);

    setLoading(true);
    try {
      const res = await api.post(`${USER_BASE}/sellerApply`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const updatedUser = { ...user, sellerStatus: "pending" };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);

      setSuccess(res.data.message || "Application submitted successfully!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit application");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="become-seller-wrap">
      <div className="become-seller-card">
        <div className="bs-header">
          <div>
            <h1>Become a Seller</h1>
            <p>Open your store and start listing products on our marketplace</p>
          </div>
          <button
            type="button"
            onClick={syncMyProfile}
            className="btn-sync"
            disabled={checkingStatus}
          >
            {checkingStatus ? "Checking..." : "Refresh Status"}
          </button>
        </div>

        {error && <div className="bs-alert-error">{error}</div>}
        {success && <div className="bs-alert-success">{success}</div>}

        {/* STATE 1: PENDING */}
        {user?.sellerStatus === "pending" && (
          <div className="bs-status-box pending">
            <h3>Application Under Review</h3>
            <p>
              We received your seller application. An admin will review your
              business document shortly. Click <strong>Refresh Status</strong>{" "}
              above to check for updates.
            </p>
          </div>
        )}

        {/* STATE 2: SUSPENDED */}
        {user?.sellerStatus === "suspended" && (
          <div className="bs-status-box suspended">
            <h3>Seller Account Suspended</h3>
            <p>
              Your seller privileges have been suspended by an administrator.
              Please contact support for assistance.
            </p>
          </div>
        )}

        {/* STATE 3: NONE OR REJECTED (Can Apply / Re-apply) */}
        {(user?.sellerStatus === "none" || user?.sellerStatus === "rejected") && (
          <>
            {user?.sellerStatus === "rejected" && (
              <div className="bs-status-box rejected">
                <h3>Previous Application Rejected</h3>
                <p>
                  Your earlier application was declined. You may update your
                  business details and submit a new application below.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="bs-form">
              <div className="bs-group">
                <label>Business / Store Name</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g., Angkor Tech Store"
                  required
                />
              </div>

              <div className="bs-group">
                <label>Business Address</label>
                <input
                  type="text"
                  value={businessAddress}
                  onChange={(e) => setBusinessAddress(e.target.value)}
                  placeholder="e.g., Street 1, Krong Battambang"
                  required
                />
              </div>

              <div className="bs-group">
                <label>Business Phone Number</label>
                <input
                  type="tel"
                  value={businessPhone}
                  onChange={(e) => setBusinessPhone(e.target.value)}
                  placeholder="e.g., +855 12 345 678"
                  required
                />
              </div>

              <div className="bs-group">
                <label>Business License / Report Document (Image)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  required
                />
              </div>

              {reportPreview && (
                <div className="bs-preview">
                  <img src={reportPreview} alt="Document preview" />
                </div>
              )}

              <button type="submit" className="btn-submit-seller" disabled={loading}>
                {loading ? "Submitting Application..." : "Submit Seller Application"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
