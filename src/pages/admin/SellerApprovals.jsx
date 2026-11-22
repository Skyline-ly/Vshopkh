
import { useEffect, useState } from "react";
import api from "../../api/axios";
import DateRangeFilter from "../../components/DateRangeFilter";
import "../../styles/sellerFlow.css";

const USER_BASE = "/user";

export default function SellerApprovals() {
  const [users, setUsers] = useState([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [actionModal, setActionModal] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");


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
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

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
  }, [statusFilter, search, page, startDate, endDate]);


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


  const handleStatusAction = async (
    applicationId,
    action,
    username
  ) => {
    if (submitting) return;

    const label =
      action === "unreject" ? "Un-reject" : "Un-suspend";

    const confirmed = window.confirm(
      `${label} ${username}?`
    );

    if (!confirmed) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await api.patch(
        `${USER_BASE}/${applicationId}/${action}`
      );

      setSuccess(res.data.message || `${label} successful`);

      await fetchApplicants();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Failed to ${label.toLowerCase()} seller`
      );
    } finally {
      setSubmitting(false);
    }
  };

 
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
          `Seller ${
            type === "reject" ? "rejected" : "suspended"
          } successfully`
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
    
      <div className="aa-header">
        <div>
          <h1>Seller Applications &amp; Management</h1>
          <p>
            Review business documents, approve, reject, or suspend accounts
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
        <DateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={(value) => {
            setStartDate(value);
            setPage(1);
          }}
          onEndDateChange={(value) => {
            setEndDate(value);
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
                        u.sellerStatus === "rejected" && (
                          <button
                            onClick={() =>
                              handleStatusAction(
                                latestApp._id,
                                "unreject",
                                u.username
                              )
                            }
                            className="btn-aa-approve"
                            disabled={submitting}
                          >
                            Un-reject
                          </button>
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

                      {latestApp &&
                        u.sellerStatus === "suspended" && (
                          <button
                            onClick={() =>
                              handleStatusAction(
                                latestApp._id,
                                "unsuspend",
                                u.username
                              )
                            }
                            className="btn-aa-approve"
                            disabled={submitting}
                          >
                            Un-suspend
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

     
      {actionModal && (
        <div className="aa-modal-backdrop">
          <div className="aa-modal">
            <h2>
              {actionModal.type === "reject"
                ? "Reject Application"
                : "Suspend Seller"}
            </h2>

            <p>
              Seller: <strong>{actionModal.username}</strong>
            </p>

            <form onSubmit={handleReasonSubmit}>
              <label>Reason (Required)</label>

              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter clear reason for the user..."
                required
                disabled={submitting}
              />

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
              alt="Seller report full preview"
            />
          </div>
        </div>
      )}
    </div>
  );
}
