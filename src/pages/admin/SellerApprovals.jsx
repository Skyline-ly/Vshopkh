
import { useEffect, useState } from "react";
import api from "../../api/axios";
import "../../styles/sellerFlow.css";

const USER_BASE = "/user";

export default function SellerApprovals() {
  const [users, setUsers] = useState([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [actionModal, setActionModal] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  // Fetch seller applications
  const fetchApplicants = async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        search,
        page,
        limit: 15,
      };

      if (statusFilter) {
        params.sellerStatus = statusFilter;
      }

      const res = await api.get(`${USER_BASE}/getAllUser`, {
        params,
      });

      setUsers(res.data.data?.users || []);
      setPages(res.data.data?.pages || 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load seller applications"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplicants();
  }, [statusFilter, search, page]);

  // Approve seller
  const handleApprove = async (applicationId, username) => {
    if (submitting) return;

    const confirmed = window.confirm(
      `Approve ${username} as a Seller?`
    );

    if (!confirmed) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await api.post(
        `${USER_BASE}/${applicationId}/approve`
      );

      setSuccess(res.data.message || "Application approved");

      await fetchApplicants();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to approve application"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Open Reject / Suspend modal
  const openReasonModal = (type, appId, username) => {
    setActionModal({
      type,
      appId,
      username,
    });

    setReason("");
    setError("");
    setSuccess("");
  };

  // Reject or Suspend seller
  const handleReasonSubmit = async (e) => {
    e.preventDefault();

    if (submitting || !reason.trim() || !actionModal) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const { type, appId } = actionModal;

      const res =
        type === "reject"
          ? await api.post(
              `${USER_BASE}/${appId}/reject`,
              { reason: reason.trim() }
            )
          : await api.patch(
              `${USER_BASE}/${appId}/suspend`,
              { reason: reason.trim() }
            );

      setSuccess(
        res.data.message ||
          `Seller ${type === "reject" ? "rejected" : "suspended"} successfully`
      );

      setActionModal(null);
      setReason("");

      await fetchApplicants();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Failed to ${actionModal.type} seller`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-approvals">
      {/* Header */}
      <div className="aa-header">
        <div>
          <h1>Seller Applications &amp; Management</h1>
          <p>
            Review business documents, approve sellers, or suspend accounts
          </p>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="aa-toolbar">
        <div className="aa-tabs">
          {[
            { label: "Pending", val: "pending" },
            { label: "Approved Sellers", val: "approved" },
            { label: "Rejected", val: "rejected" },
            { label: "Suspended", val: "suspended" },
            { label: "All Users", val: "" },
          ].map((t) => (
            <button
              key={t.label}
              className={
                statusFilter === t.val
                  ? "aa-tab active"
                  : "aa-tab"
              }
              onClick={() => {
                setStatusFilter(t.val);
                setPage(1);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          className="aa-search"
          placeholder="Search username or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {/* Alerts */}
      {error && (
        <div className="aa-alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="aa-alert-success">
          {success}
        </div>
      )}

      {/* Table */}
      <div className="aa-table-wrap">
        {loading ? (
          <p className="aa-empty">Loading records...</p>
        ) : users.length === 0 ? (
          <p className="aa-empty">
            No records found for this filter.
          </p>
        ) : (
          <table className="aa-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Business Info</th>
                <th>Report Doc</th>
                <th>Status</th>
                <th>Admin Note</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {users.map((u) => {
                const latestApp = u.sellerApplications?.[0];

                return (
                  <tr key={u._id}>
                    {/* User */}
                    <td>
                      <div className="aa-user-name">
                        {u.username}
                      </div>

                      <div className="aa-user-email">
                        {u.email}
                      </div>

                      <small className="aa-role-tag">
                        Role: {u.role}
                      </small>
                    </td>

                    {/* Business Info */}
                    <td>
                      {latestApp ? (
                        <div className="aa-biz-info">
                          <strong>
                            {latestApp.businessName}
                          </strong>

                          <div>
                            {latestApp.businessPhone}
                          </div>

                          <small>
                            {latestApp.businessAddress}
                          </small>
                        </div>
                      ) : (
                        <span className="aa-muted">
                          No application
                        </span>
                      )}
                    </td>

                    {/* Report Document */}
                    <td>
                      {latestApp?.report?.url ? (
                        <img
                          src={latestApp.report.url}
                          alt="Seller report"
                          className="aa-doc-thumb"
                          onClick={() =>
                            setPreviewUrl(latestApp.report.url)
                          }
                          title="Click to enlarge"
                        />
                      ) : (
                        <span className="aa-muted">—</span>
                      )}
                    </td>

                    {/* Seller Status */}
                    <td>
                      <span
                        className={`status-badge status-${u.sellerStatus}`}
                      >
                        {u.sellerStatus}
                      </span>
                    </td>

                    {/* Admin Note */}
                    <td>
                      {latestApp?.reason ? (
                        <span className="aa-reason">
                          {latestApp.reason}
                        </span>
                      ) : (
                        <span className="aa-muted">—</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="aa-actions">
                      {latestApp &&
                        u.sellerStatus === "pending" && (
                          <>
                            <button
                              onClick={() =>
                                handleApprove(
                                  latestApp._id,
                                  u.username
                                )
                              }
                              className="btn-aa-approve"
                              disabled={submitting}
                            >
                              Approve
                            </button>

                            <button
                              onClick={() =>
                                openReasonModal(
                                  "reject",
                                  latestApp._id,
                                  u.username
                                )
                              }
                              className="btn-aa-reject"
                              disabled={submitting}
                            >
                              Reject
                            </button>
                          </>
                        )}

                      {latestApp &&
                        u.sellerStatus === "approved" && (
                          <button
                            onClick={() =>
                              openReasonModal(
                                "suspend",
                                latestApp._id,
                                u.username
                              )
                            }
                            className="btn-aa-suspend"
                            disabled={submitting}
                          >
                            Suspend
                          </button>
                        )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="aa-pagination">
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>

          <span>
            Page {page} of {pages}
          </span>

          <button
            disabled={page >= pages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}

      {/* Reject / Suspend Reason Modal */}
      {actionModal && (
        <div className="aa-modal-backdrop">
          <div className="aa-modal-card">
            <h2>
              {actionModal.type === "reject"
                ? "Reject Application"
                : "Suspend Seller"}
              : {actionModal.username}
            </h2>

            <form onSubmit={handleReasonSubmit}>
              <div className="aa-modal-group">
                <label>Reason (Required)</label>

                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter clear reason for the user..."
                  required
                  disabled={submitting}
                />
              </div>

              <div className="aa-modal-actions">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="btn-aa-cancel"
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn-aa-confirm"
                  disabled={submitting || !reason.trim()}
                >
                  {submitting
                    ? "Submitting..."
                    : actionModal.type === "reject"
                    ? "Confirm Reject"
                    : "Confirm Suspend"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Document Image Preview */}
      {previewUrl && (
        <div
          className="aa-modal-backdrop"
          onClick={() => setPreviewUrl("")}
        >
          <div
            className="aa-image-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewUrl("")}
              className="btn-aa-cancel"
            >
              Close Preview
            </button>

            <img
              src={previewUrl}
              alt="Seller document preview"
              className="aa-preview-image"
            />
          </div>
        </div>
      )}
    </div>
  );
}
