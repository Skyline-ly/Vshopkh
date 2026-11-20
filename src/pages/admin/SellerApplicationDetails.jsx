import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getSellerApplication,
  approveSeller,
  rejectSeller,
  suspendSeller,
} from "../../api/apiendpoint";
import "./SellerApplicationDetails.css";

const SellerApplicationDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchApplication = async () => {
    try {
      setLoading(true);
      const res = await getSellerApplication(id);
      setApplication(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load application.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplication();
  }, [id]);

  const handleAction = async (action) => {
    if (action !== "approve" && !reason.trim()) {
      setError("Please enter a reason.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");

      if (action === "approve") {
        await approveSeller(id);
      } else if (action === "reject") {
        await rejectSeller(id, reason);
      } else if (action === "suspend") {
        await suspendSeller(id, reason);
      }

      navigate("/admin/users");
    } catch (err) {
      setError(err.response?.data?.message || "Action failed.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="application-page">
        <p className="loading-text">Loading application...</p>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="application-page">
        <p className="error-message">{error || "Application not found."}</p>
      </div>
    );
  }

  const isPending = application.status === "pending";
  const isApproved = application.status === "approved";

  return (
    <div className="application-page">
      <div className="application-card">
        <div className="card-header">
          <h1>Seller Application</h1>
          <span className={`status-badge status-${application.status}`}>
            {application.status}
          </span>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="info-grid">
          <div className="info-item">
            <label>Applicant</label>
            <p>{application.user?.username || "—"}</p>
          </div>

          <div className="info-item">
            <label>Email</label>
            <p>{application.user?.email || "—"}</p>
          </div>

          <div className="info-item">
            <label>Business Name</label>
            <p>{application.businessName || "—"}</p>
          </div>

          <div className="info-item">
            <label>Phone</label>
            <p>{application.businessPhone || "—"}</p>
          </div>

          <div className="info-item full">
            <label>Business Address</label>
            <p>{application.businessAddress || "—"}</p>
          </div>
        </div>

        {/* Report Image */}
        {application.report?.url && (
          <div className="report-section">
            <h3>Business Report</h3>
            <a
              href={application.report.url}
              target="_blank"
              rel="noreferrer"
              className="report-link"
            >
              <img
                src={application.report.url}
                alt="Business report"
                className="report-image"
              />
            </a>
          </div>
        )}

        {/* Actions */}
        {isPending && (
          <div className="actions-section">
            <button
              className="btn btn-approve"
              disabled={actionLoading}
              onClick={() => handleAction("approve")}
            >
              {actionLoading ? "Processing..." : "Approve Seller"}
            </button>

            <textarea
              placeholder="Reason for rejection..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />

            <button
              className="btn btn-reject"
              disabled={actionLoading}
              onClick={() => handleAction("reject")}
            >
              Reject Application
            </button>
          </div>
        )}

        {isApproved && (
          <div className="actions-section">
            <textarea
              placeholder="Reason for suspension..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />

            <button
              className="btn btn-suspend"
              disabled={actionLoading}
              onClick={() => handleAction("suspend")}
            >
              Suspend Seller
            </button>
          </div>
        )}

        <button className="btn btn-back" onClick={() => navigate("/admin/users")}>
          ← Back to Users
        </button>
      </div>
    </div>
  );
};

export default SellerApplicationDetails;