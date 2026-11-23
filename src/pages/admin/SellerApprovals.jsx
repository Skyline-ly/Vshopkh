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

  const [template, setTemplate] = useState(null);
  const [tplTitle, setTplTitle] = useState("Official Seller Registration Form");
  const [tplFile, setTplFile] = useState(null);
  const [tplUploading, setTplUploading] = useState(false);

  const fetchTemplate = async () => {
    try {
      const res = await api.get(`${USER_BASE}/seller-template`);
      setTemplate(res.data?.data || null);
      if (res.data?.data?.title) {
        setTplTitle(res.data.data.title);
      }
    } catch {
     
    }
  };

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

      const res = await api.get(`${USER_BASE}/getAllUser`, { params });

      setUsers(res.data.data?.users || []);
      setPages(res.data.data?.pages || 1);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load seller applications"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplate();
  }, []);

  useEffect(() => {
    fetchApplicants();
  }, [statusFilter, search, page, startDate, endDate]);

  const handleUploadTemplate = async (e) => {
    e.preventDefault();
    if (!tplFile || tplUploading) return;

    setTplUploading(true);
    setError("");
    setSuccess("");

    try {
      const fd = new FormData();
      fd.append(
        "title",
        tplTitle.trim() || "Official Seller Registration Form"
      );
      fd.append("report", tplFile);

      const res = await api.post(`${USER_BASE}/seller-template`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setTemplate(res.data?.data || null);
      setTplFile(null);
      setSuccess(res.data?.message || "Form template uploaded");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to upload form template"
      );
    } finally {
      setTplUploading(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!window.confirm("Delete the current seller form template?")) return;

    setTplUploading(true);
    setError("");
    setSuccess("");

    try {
      const res = await api.delete(`${USER_BASE}/seller-template`);
      setTemplate(null);
      setSuccess(res.data?.message || "Form template deleted");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to delete form template"
      );
    } finally {
      setTplUploading(false);
    }
  };

  const handleApprove = async (applicationId, username) => {
    if (submitting) return;

    if (!window.confirm(`Approve ${username} as a Seller?`)) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await api.post(`${USER_BASE}/${applicationId}/approve`);
      setSuccess(res.data.message || "Application approved");
      await fetchApplicants();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve application");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusAction = async (applicationId, action, username) => {
    if (submitting) return;

    const label = action === "unreject" ? "Un-reject" : "Un-suspend";
    if (!window.confirm(`${label} ${username}?`)) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await api.patch(`${USER_BASE}/${applicationId}/${action}`);
      setSuccess(res.data.message || `${label} successful`);
      await fetchApplicants();
    } catch (err) {
      setError(
        err.response?.data?.message || `Failed to ${label.toLowerCase()} seller`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openReasonModal = (type, appId, username) => {
    setActionModal({ type, appId, username });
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
          ? await api.post(`${USER_BASE}/${appId}/reject`, {
              reason: reason.trim(),
            })
          : await api.patch(`${USER_BASE}/${appId}/suspend`, {
              reason: reason.trim(),
            });

      setSuccess(
        res.data.message ||
          `Seller ${type === "reject" ? "rejected" : "suspended"} successfully`
      );

      setActionModal(null);
      setReason("");
      await fetchApplicants();
    } catch (err) {
      setError(
        err.response?.data?.message || `Failed to ${actionModal.type} seller`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getLatestApp = (user) => {
    const apps = user.sellerApplications || [];
    if (!apps.length) return null;
    return [...apps].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    )[0];
  };

  return (
    <div className="admin-approvals">
      <div className="aa-header">
        <div>
          <h1>Seller Applications &amp; Management</h1>
          <p>
            Manage the official seller registration form template and review
            seller applications
          </p>
        </div>
      </div>

      {/* Template card */}
      <div
        style={{
          background: "#1e293b",
          border: "1px solid #334155",
          borderRadius: 12,
          padding: 16,
          marginBottom: 20,
          color: "#f8fafc",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div>
            <strong style={{ fontSize: 15 }}>
              Official Blank Seller Registration Form (Cloudinary)
            </strong>
            <div style={{ fontSize: 12, color: "#94a3b8" }}>
              Upload the blank form so customers can download, fill it, and
              submit when applying.
            </div>
          </div>

          {template?.report?.url && (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                className="aa-tab"
                onClick={() => setPreviewUrl(template.report.url)}
              >
                Preview Current Form
              </button>
              <button
                type="button"
                onClick={handleDeleteTemplate}
                disabled={tplUploading}
                style={{
                  background: "#dc2626",
                  color: "#fff",
                  border: "none",
                  padding: "7px 12px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Delete Form
              </button>
            </div>
          )}
        </div>

        <form
          onSubmit={handleUploadTemplate}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
          }}
        >
          <input
            type="text"
            className="aa-search"
            value={tplTitle}
            onChange={(e) => setTplTitle(e.target.value)}
            placeholder="Form title (e.g., Seller Registration Form)"
          />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setTplFile(e.target.files?.[0] || null)}
          />
          <button
            type="submit"
            disabled={!tplFile || tplUploading}
            style={{
              background: "#10b981",
              color: "#fff",
              border: "none",
              padding: "8px 16px",
              borderRadius: 8,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {tplUploading
              ? "Uploading..."
              : template
              ? "Replace Form Template"
              : "Upload Form Template"}
          </button>
        </form>
      </div>

      {/* Filters */}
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
              type="button"
              className={statusFilter === t.val ? "aa-tab active" : "aa-tab"}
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
      {error && <div className="aa-alert aa-alert-error">{error}</div>}
      {success && <div className="aa-alert aa-alert-success">{success}</div>}

      {/* Table */}
      {loading ? (
        <p>Loading records...</p>
      ) : users.length === 0 ? (
        <p>No records found for this filter.</p>
      ) : (
        <div className="aa-table-wrap">
          <table className="aa-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Business &amp; Bank Info</th>
                <th>Report Doc</th>
                <th>Status</th>
                <th>Admin Note</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const latestApp = getLatestApp(u);

                return (
                  <tr key={u._id}>
                    <td>
                      <div>
                        <strong>{u.username}</strong>
                      </div>
                      <div style={{ fontSize: 12, color: "#94a3b8" }}>
                        {u.email}
                      </div>
                      {u.phone && (
                        <div style={{ fontSize: 12, color: "#94a3b8" }}>
                          {u.phone}
                        </div>
                      )}
                    </td>

                    <td>
                      {latestApp ? (
                        <div style={{ fontSize: 13 }}>
                          <div>
                            <strong>{latestApp.businessName}</strong>
                          </div>
                          <div>{latestApp.businessPhone}</div>
                          <div style={{ color: "#94a3b8" }}>
                            {latestApp.businessAddress}
                          </div>
                          {(latestApp.bankName ||
                            latestApp.bankAccountName ||
                            latestApp.bankAccountNumber) && (
                            <div style={{ marginTop: 6, color: "#cbd5e1" }}>
                              {latestApp.bankName && (
                                <div>Bank: {latestApp.bankName}</div>
                              )}
                              {latestApp.bankAccountName && (
                                <div>Name: {latestApp.bankAccountName}</div>
                              )}
                              {latestApp.bankAccountNumber && (
                                <div>Acc: {latestApp.bankAccountNumber}</div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: "#64748b" }}>—</span>
                      )}
                    </td>

                    <td>
                      {latestApp?.report?.url ? (
                        <button
                          type="button"
                          className="aa-tab"
                          onClick={() => setPreviewUrl(latestApp.report.url)}
                        >
                          View Report
                        </button>
                      ) : (
                        <span style={{ color: "#64748b" }}>—</span>
                      )}
                    </td>

                    <td>
                      <span className={`aa-status ${u.sellerStatus || "none"}`}>
                        {u.sellerStatus || "none"}
                      </span>
                      {latestApp?.status && (
                        <div style={{ fontSize: 11, color: "#94a3b8" }}>
                          App: {latestApp.status}
                        </div>
                      )}
                    </td>

                    <td>
                      {latestApp?.reason ? (
                        <span style={{ fontSize: 13 }}>{latestApp.reason}</span>
                      ) : (
                        <span style={{ color: "#64748b" }}>—</span>
                      )}
                    </td>

                    <td>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 6,
                        }}
                      >
                        {latestApp?.status === "pending" && (
                          <>
                            <button
                              type="button"
                              className="aa-btn-approve"
                              disabled={submitting}
                              onClick={() =>
                                handleApprove(latestApp._id, u.username)
                              }
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="aa-btn-reject"
                              disabled={submitting}
                              onClick={() =>
                                openReasonModal(
                                  "reject",
                                  latestApp._id,
                                  u.username
                                )
                              }
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {latestApp?.status === "approved" && (
                          <button
                            type="button"
                            className="aa-btn-suspend"
                            disabled={submitting}
                            onClick={() =>
                              openReasonModal(
                                "suspend",
                                latestApp._id,
                                u.username
                              )
                            }
                          >
                            Suspend
                          </button>
                        )}

                        {latestApp?.status === "rejected" && (
                          <button
                            type="button"
                            className="aa-tab"
                            disabled={submitting}
                            onClick={() =>
                              handleStatusAction(
                                latestApp._id,
                                "unreject",
                                u.username
                              )
                            }
                          >
                            Un-reject
                          </button>
                        )}

                        {latestApp?.status === "suspended" && (
                          <button
                            type="button"
                            className="aa-tab"
                            disabled={submitting}
                            onClick={() =>
                              handleStatusAction(
                                latestApp._id,
                                "unsuspend",
                                u.username
                              )
                            }
                          >
                            Un-suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button
            type="button"
            className="aa-tab"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Prev
          </button>
          <span style={{ alignSelf: "center" }}>
            Page {page} of {pages}
          </span>
          <button
            type="button"
            className="aa-tab"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}

      {/* Reject / Suspend modal */}
      {actionModal && (
        <div
          className="aa-modal-backdrop"
          onClick={() => setActionModal(null)}
        >
          <div className="aa-modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              {actionModal.type === "reject" ? "Reject" : "Suspend"}{" "}
              {actionModal.username}
            </h3>

            <form onSubmit={handleReasonSubmit}>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter reason..."
                required
              />
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button type="button" onClick={() => setActionModal(null)}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !reason.trim()}
                >
                  {submitting ? "Submitting..." : "Confirm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image preview */}
      {previewUrl && (
        <div
          className="aa-modal-backdrop"
          onClick={() => setPreviewUrl("")}
        >
          <div
            className="aa-modal"
            style={{ maxWidth: 680 }}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewUrl}
              alt="Document preview"
              style={{
                width: "100%",
                maxHeight: "75vh",
                objectFit: "contain",
              }}
            />
            <div style={{ marginTop: 10, textAlign: "right" }}>
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                style={{ marginRight: 12, color: "#38bdf8" }}
              >
                Open Full Image ↗
              </a>
              <button type="button" onClick={() => setPreviewUrl("")}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}