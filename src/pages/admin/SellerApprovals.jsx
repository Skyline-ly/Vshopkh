import { useEffect, useState } from "react";
import { FileText, Mail, MoreHorizontal } from "lucide-react";
import api from "../../api/axios";
import DateRangeFilter from "../../components/DateRangeFilter";
import LoadingSpinner from "../../components/LoadingSpinner";
import "../../styles/sellerFlow.css";

const USER_BASE = "/user";
const PAGE_SIZE = 20;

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
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [templateError, setTemplateError] = useState("");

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
        limit: PAGE_SIZE,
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

  const openTemplateModal = () => {
    setTemplateError("");
    setError("");
    setSuccess("");
    setTplFile(null);
    setIsTemplateModalOpen(true);
  };

  const closeTemplateModal = () => {
    if (tplUploading) return;
    setIsTemplateModalOpen(false);
    setTplFile(null);
    setTemplateError("");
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
    setTemplateError("");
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
      setIsTemplateModalOpen(false);
    } catch (err) {
      setTemplateError(
        err.response?.data?.message || "Failed to upload form template"
      );
    } finally {
      setTplUploading(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!window.confirm("Delete the current seller form template?")) return;

    setTplUploading(true);
    setTemplateError("");
    setSuccess("");

    try {
      const res = await api.delete(`${USER_BASE}/seller-template`);
      setTemplate(null);
      setSuccess(res.data?.message || "Form template deleted");
      setIsTemplateModalOpen(false);
      setTplFile(null);
    } catch (err) {
      setTemplateError(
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

  const pageNumbers = Array.from(
    { length: Math.min(5, pages) },
    (_, index) => Math.max(1, Math.min(page - 2, pages - 4)) + index
  );

  return (
    <div className="admin-approvals seller-approvals-page">
      <div className="aa-header seller-approvals-header">
        <div>
          <h1>Seller Applications &amp; Management</h1>
          <p>
            Manage the official seller registration form template and review
            seller applications.
          </p>
        </div>
        <button
          type="button"
          className="seller-template-open"
          onClick={openTemplateModal}
        >
          + Add Report
        </button>
      </div>

      {isTemplateModalOpen && (
        <div
          className="aa-modal-backdrop seller-template-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !tplUploading
            ) {
              closeTemplateModal();
            }
          }}
        >
          <section
            className="seller-template-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="seller-template-modal-title"
          >
            <div className="seller-template-modal__header">
              <h2 id="seller-template-modal-title">
                {template ? "Update Report" : "Add Report"}
              </h2>
              <button
                type="button"
                onClick={closeTemplateModal}
                disabled={tplUploading}
                aria-label="Close report form"
              >
                ×
              </button>
            </div>

            <p className="seller-template-description">
              Upload the blank form so customers can download, fill it, and
              submit when applying.
            </p>

            {template?.report?.url && (
              <div className="seller-template-actions">
                <button
                  type="button"
                  className="seller-template-preview"
                  onClick={() => setPreviewUrl(template.report.url)}
                >
                  Preview Current Form
                </button>
                <button
                  type="button"
                  onClick={handleDeleteTemplate}
                  disabled={tplUploading}
                  className="seller-template-delete"
                >
                  Delete Form
                </button>
              </div>
            )}

            {templateError && (
              <div className="aa-alert aa-alert-error">{templateError}</div>
            )}

            <form
              onSubmit={handleUploadTemplate}
              className="seller-template-form"
            >
              <label className="seller-template-field">
                <span>Report title</span>
                <input
                  type="text"
                  className="aa-search seller-template-title"
                  value={tplTitle}
                  onChange={(e) => setTplTitle(e.target.value)}
                  placeholder="Form title (e.g., Seller Registration Form)"
                />
              </label>
              <label className="seller-template-field">
                <span>Blank report form</span>
                <input
                  type="file"
                  className="seller-template-file"
                  accept="image/*"
                  onChange={(e) => setTplFile(e.target.files?.[0] || null)}
                />
              </label>
              <div className="seller-template-modal__actions">
                <button
                  type="button"
                  onClick={closeTemplateModal}
                  disabled={tplUploading}
                  className="seller-template-cancel"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!tplFile || tplUploading}
                  className="seller-template-upload"
                >
                  {tplUploading
                    ? "Uploading..."
                    : template
                    ? "Replace Form Template"
                    : "Upload Form Template"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <div className="aa-toolbar seller-approvals-toolbar">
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

        <input
          type="text"
          className="aa-search seller-approvals-search"
          placeholder="Search username or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {error && <div className="aa-alert aa-alert-error">{error}</div>}
      {success && <div className="aa-alert aa-alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner label="Loading seller records" />
      ) : users.length === 0 ? (
        <p>No records found for this filter.</p>
      ) : (
        <div className="aa-table-wrap seller-approvals-table-wrap">
          <table className="aa-table seller-approvals-table">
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
                const latestApp = getLatestApp(u);

                return (
                  <tr key={u._id}>
                    <td>
                      <div>
                        <strong>{u.username}</strong>
                      </div>
                      <div className="seller-approval-secondary">
                        {u.email}
                      </div>
                      {u.phone && (
                        <div className="seller-approval-secondary">
                          {u.phone}
                        </div>
                      )}
                    </td>

                    <td>
                      {latestApp ? (
                        <div className="seller-approval-business">
                          <div>
                            <strong>{latestApp.businessName}</strong>
                          </div>
                          <div>{latestApp.businessPhone}</div>
                          <div style={{ color: "#94a3b8" }}>
                            {latestApp.businessAddress}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: "#64748b" }}>—</span>
                      )}
                    </td>

                    <td>
                      {latestApp?.report?.url ? (
                        <button
                          type="button"
                          className="seller-report-button"
                          onClick={() => setPreviewUrl(latestApp.report.url)}
                        >
                          <FileText size={13} aria-hidden="true" />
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
                        <div className="seller-approval-secondary">
                          App: {latestApp.status}
                        </div>
                      )}
                    </td>

                    <td>
                      {latestApp?.reason ? (
                        <span>{latestApp.reason}</span>
                      ) : (
                        <span style={{ color: "#64748b" }}>—</span>
                      )}
                    </td>

                    <td>
                      <div className="aa-row-actions">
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

                        <details className="seller-more-actions">
                          <summary aria-label={`More actions for ${u.username}`}>
                            <MoreHorizontal size={16} aria-hidden="true" />
                          </summary>
                          <div className="seller-more-actions__menu">
                            <a href={`mailto:${u.email}`}>
                              <Mail size={14} aria-hidden="true" />
                              Email seller
                            </a>
                          </div>
                        </details>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && users.length > 0 && (
        <div className="aa-pagination seller-approvals-pagination">
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            ‹
          </button>
          {pageNumbers.map((pageNumber) => (
            <button
              key={pageNumber}
              type="button"
              aria-label={`Page ${pageNumber}`}
              aria-current={pageNumber === page ? "page" : undefined}
              onClick={() => setPage(pageNumber)}
            >
              {pageNumber}
            </button>
          ))}
          <button
            type="button"
            aria-label="Next page"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            ›
          </button>
        </div>
      )}

      {actionModal && (
        <div
          className="aa-modal-backdrop"
          onClick={() => setActionModal(null)}
        >
          <div
            className="aa-modal seller-approvals-modal"
            onClick={(e) => e.stopPropagation()}
          >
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

      {previewUrl && (
        <div
          className="aa-modal-backdrop"
          onClick={() => setPreviewUrl("")}
        >
          <div
            className="aa-modal seller-approvals-modal seller-approvals-modal--preview"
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
            <div className="seller-approvals-modal__actions">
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