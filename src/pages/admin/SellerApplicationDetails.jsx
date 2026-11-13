
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

  
import { getSellerApplication,
  approveSeller,
  rejectSeller,
  suspendSeller,} from "../../api/apiendpoint";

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
      setError(
        err.response?.data?.message || "Failed to load application."
      );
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
      setError(
        err.response?.data?.message || "Action failed."
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <p>Loading application...</p>;
  if (!application) return <p>{error || "Application not found."}</p>;

  const isPending = application.status === "pending";
  const isApproved = application.status === "approved";

  return (
    <div style={container}>
      <h2>Seller Application</h2>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <p><strong>Applicant:</strong> {application.user?.username}</p>
      <p><strong>Email:</strong> {application.user?.email}</p>
      <p><strong>Business:</strong> {application.businessName}</p>
      <p><strong>Address:</strong> {application.businessAddress}</p>
      <p><strong>Phone:</strong> {application.businessPhone}</p>
      <p><strong>Status:</strong> {application.status}</p>

      {application.report?.url && (
        <div>
          <h3>Business Report</h3>
          <a
            href={application.report.url}
            target="_blank"
            rel="noreferrer"
          >
            <img
              src={application.report.url}
              alt="Business report"
              style={{ maxWidth: "400px", width: "100%" }}
            />
          </a>
        </div>
      )}

      {isPending && (
        <div style={actions}>
          <button
            disabled={actionLoading}
            onClick={() => handleAction("approve")}
          >
            Approve Seller
          </button>

          <textarea
            placeholder="Reason for rejection"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />

          <button
            disabled={actionLoading}
            onClick={() => handleAction("reject")}
          >
            Reject Application
          </button>
        </div>
      )}

      {isApproved && (
        <div style={actions}>
          <textarea
            placeholder="Reason for suspension"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />

          <button
            disabled={actionLoading}
            onClick={() => handleAction("suspend")}
          >
            Suspend Seller
          </button>
        </div>
      )}
    </div>
  );
};

const container = {
  maxWidth: "650px",
  margin: "40px auto",
  padding: "25px",
  border: "1px solid #ddd",
  borderRadius: "10px",
};

const actions = {
  display: "flex",
  flexDirection: "column",
  gap: "12px",
  marginTop: "25px",
};

export default SellerApplicationDetails;
