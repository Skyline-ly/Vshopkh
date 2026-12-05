import { useEffect, useState } from "react";
import api from "../../api/axios";
import AdminSelect from "../../components/AdminSelect";
import LoadingSpinner from "../../components/LoadingSpinner";
import "../../styles/adminAttributes.css";

const INPUT_TYPES = ["select", "text", "color", "number"];
const PAGE_SIZE = 20;

export default function AdminAttributes() {
  const [attributes, setAttributes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showTrash, setShowTrash] = useState(false);
  const [page, setPage] = useState(1);


  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAttr, setEditingAttr] = useState(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [inputType, setInputType] = useState("select");
  const [optionsText, setOptionsText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchAttributes = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/attribute", {
        params: {
          search: search.trim() || undefined,
          isActive: showTrash ? "false" : "true",
        },
      });
      setAttributes(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load attributes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttributes();
  }, [search, showTrash]);

  const pageCount = Math.max(1, Math.ceil(attributes.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleAttributes = attributes.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const pageNumbers = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) =>
      Math.max(1, Math.min(currentPage - 2, pageCount - 4)) + index
  );
  const openCreateModal = () => {
    setEditingAttr(null);
    setName("");
    setCode("");
    setInputType("select");
    setOptionsText("");
    setError("");
    setIsModalOpen(true);
  };

  const openEditModal = (attr) => {
    setEditingAttr(attr);
    setName(attr.name || "");
    setCode(attr.code || "");
    setInputType(attr.inputType || "select");
    setOptionsText((attr.options || []).join(", "));
    setError("");
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const optionsArray =
      inputType === "select"
        ? optionsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    try {
      setSubmitting(true);
      setError("");
      const payload = {
        name: name.trim(),
        code: code.trim() || undefined,
        inputType,
        options: optionsArray,
      };

      if (editingAttr) {
        await api.put(`/attribute/update/${editingAttr._id}`, payload);
      } else {
        await api.post("/attribute/create", payload);
      }

      setIsModalOpen(false);
      fetchAttributes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save attribute");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSoftDelete = async (attr) => {
    if (!window.confirm(`Move "${attr.name}" to trash?`)) return;
    try {
      await api.delete(`/attribute/delete/${attr._id}`);
      fetchAttributes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete attribute");
    }
  };

  const handleRestore = async (attr) => {
    try {
      await api.patch(`/attribute/restore/${attr._id}`);
      fetchAttributes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to restore attribute");
    }
  };

  return (
    <div className="attr-page">
      <div className="attr-header">
        <div>
          <h1>Product Attributes</h1>
          <p className="attr-subtitle">
            Define reusable options like Color, Size, RAM, Brand, and Condition
          </p>
        </div>
      </div>

      <div className="attr-toolbar">
        <div className="attr-actions">
          <button
            type="button"
            className="attr-trash-toggle"
            onClick={() => {
              setShowTrash((v) => !v);
              setPage(1);
            }}
          >
            {showTrash ? "← Active Attributes" : "Trash"}
          </button>

          {!showTrash && (
            <button
              type="button"
              className="btn-create"
              onClick={openCreateModal}
            >
              + New Attribute
            </button>
          )}
        </div>
        <input
          type="text"
          className="attr-search"
          placeholder="Search attributes by name or code..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {error && <div className="attr-error">{error}</div>}

      {loading ? (
        <LoadingSpinner label="Loading attributes" />
      ) : attributes.length === 0 ? (
        <div className="attr-empty">
          No {showTrash ? "trashed" : "active"} attributes found.
        </div>
      ) : (
        <div className="attr-table-wrap admin-attributes-list">
          <table className="attr-table admin-attributes-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Input Type</th>
                <th>Predefined Options</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleAttributes.map((attr) => (
                <tr key={attr._id}>
                  <td>
                    <strong>{attr.name}</strong>
                  </td>
                  <td>
                    <code>{attr.code}</code>
                  </td>
                  <td>
                    <span className="type-badge">{attr.inputType}</span>
                  </td>
                  <td>
                    {attr.options?.length > 0
                      ? attr.options.join(", ")
                      : "—"}
                  </td>
                  <td className="row-actions">
                    {!showTrash ? (
                      <>
                        <button
                          type="button"
                          className="btn-edit"
                          onClick={() => openEditModal(attr)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-delete"
                          onClick={() => handleSoftDelete(attr)}
                        >
                          Delete
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn-restore"
                        onClick={() => handleRestore(attr)}
                      >
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && attributes.length > 0 && (
        <div className="admin-list-pagination attr-pagination">
          <div>
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              ‹
            </button>
            {pageNumbers.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                aria-label={`Page ${pageNumber}`}
                aria-current={pageNumber === currentPage ? "page" : undefined}
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage >= pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              ›
            </button>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="modal-backdrop">
          <div
            className="modal-card attr-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="attr-modal-title"
          >
            <div className="attr-modal-header">
              <h2 id="attr-modal-title">
                {editingAttr ? "Edit Attribute" : "Create Attribute"}
              </h2>
              <button
                type="button"
                className="attr-modal-close"
                onClick={() => setIsModalOpen(false)}
                disabled={submitting}
                aria-label="Close attribute form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-group">
                <label>Attribute Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Condition"
                  required
                />
              </div>

              <div className="modal-group">
                <label>Code (Optional — auto-generated from name if blank)</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g., condition"
                />
              </div>

              <div className="modal-group">
                <label>Input Type</label>
                <AdminSelect
                  value={inputType}
                  onChange={setInputType}
                  ariaLabel="Input type"
                  fullWidth
                  options={INPUT_TYPES.map((type) => ({
                    value: type,
                    label: type,
                  }))}
                />
              </div>

              {inputType === "select" && (
                <div className="modal-group">
                  <label>Predefined Options (comma-separated)</label>
                  <input
                    type="text"
                    value={optionsText}
                    onChange={(e) => setOptionsText(e.target.value)}
                    placeholder="e.g., New, Secondhand"
                  />
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-cancel"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-save"
                  disabled={submitting}
                >
                  {submitting ? "Saving..." : "Save Attribute"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
