import { useEffect, useState } from "react";
import api from "../../api/axios";
import DateRangeFilter from "../../components/DateRangeFilter";
import LoadingSpinner from "../../components/LoadingSpinner";
import "../../styles/adminCategory.css";
const BASE_PATH = "/category"; // Change to "/category" if your server uses /api/category
const PAGE_SIZE = 20;

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [tab, setTab] = useState("active"); // "active" | "trash"
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [name, setName] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        search,
        isActive: tab === "active" ? "true" : "false",
        page,
        limit: PAGE_SIZE,
      };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get(`${BASE_PATH}/getAllCategory`, { params });

      setCategories(res.data.data || []);
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [tab, page, search, startDate, endDate]);

  const pageNumbers = Array.from(
    { length: Math.min(5, pages) },
    (_, index) => Math.max(1, Math.min(page - 2, pages - 4)) + index
  );

  const handleTabChange = (newTab) => {
    setTab(newTab);
    setPage(1);
    setError("");
    setSuccess("");
  };

  const openCreateModal = () => {
    setEditingCategory(null);
    setName("");
    setImageFile(null);
    setImagePreview("");
    setError("");
    setSuccess("");
    setIsModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setName(cat.name);
    setImageFile(null);
    setImagePreview(cat.image?.url || "");
    setError("");
    setSuccess("");
    setIsModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      return setError("Category name is required");
    }

    if (!editingCategory && !imageFile) {
      return setError("Category image is required");
    }

    const formData = new FormData();
    formData.append("name", name.trim());
    if (imageFile) {
      formData.append("image", imageFile);
    }

    setSubmitting(true);

    try {
      if (editingCategory) {
        await api.put(`${BASE_PATH}/${editingCategory._id}/update`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccess("Category updated successfully");
      } else {
        await api.post(`${BASE_PATH}/create`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccess("Category created successfully");
      }

      setIsModalOpen(false);
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save category");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSoftDelete = async (id) => {
    setError("");
    setSuccess("");

    if (!window.confirm("Move this category to trash?")) return;

    try {
      const res = await api.patch(`${BASE_PATH}/${id}/soft-delete`);
      setSuccess(res.data.message || "Moved to trash");
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to move category to trash");
    }
  };

  const handleRestore = async (id) => {
    setError("");
    setSuccess("");

    try {
      const res = await api.patch(`${BASE_PATH}/${id}/restore`);
      setSuccess(res.data.message || "Category restored");
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to restore category");
    }
  };

  const handleHardDelete = async (id) => {
    setError("");
    setSuccess("");

    if (!window.confirm("Permanently delete this category? This cannot be undone.")) return;

    try {
      const res = await api.post(`${BASE_PATH}/${id}/delete`);
      setSuccess(res.data.message || "Category permanently deleted");
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to permanently delete category");
    }
  };

  return (
    <div className="cat-manager">
      <div className="cat-header">
        <div>
          <h1>Category Management</h1>
          <p className="cat-subtitle">
            Total {tab} categories: {total}
          </p>
        </div>

      </div>

      <div className="cat-toolbar">
        <div className="cat-leading-controls">
          <div className="cat-tabs">
            <button
              className={tab === "active" ? "tab-btn active" : "tab-btn"}
              onClick={() => handleTabChange("active")}
            >
              Active Categories
            </button>
            <button
              className={tab === "trash" ? "tab-btn active trash" : "tab-btn"}
              onClick={() => handleTabChange("trash")}
            >
              Trash
            </button>
          </div>
          <button onClick={openCreateModal} className="btn-create">
            + New Category
          </button>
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
          className="cat-search"
          placeholder="Search category name..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div className="cat-table-wrap">
        {loading ? (
          <LoadingSpinner label="Loading categories" />
        ) : categories.length === 0 ? (
          <p className="cat-empty">No {tab} categories found.</p>
        ) : (
          <table className="cat-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Category Name</th>
                <th>Status</th>
                <th>{tab === "active" ? "Created" : "Deleted At"}</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat._id}>
                  <td>
                    <img
                      src={cat.image?.url}
                      alt={cat.name}
                      className="cat-thumb"
                    />
                  </td>
                  <td className="cat-name">{cat.name}</td>
                  <td>
                    <span className={cat.isActive ? "badge-active" : "badge-trash"}>
                      {cat.isActive ? "Active" : "In Trash"}
                    </span>
                  </td>
                  <td>
                    {cat.deletedAt
                      ? new Date(cat.deletedAt).toLocaleDateString()
                      : new Date(cat.createdAt).toLocaleDateString()}
                  </td>
                  <td className="cat-actions">
                    {tab === "active" ? (
                      <>
                        <button onClick={() => openEditModal(cat)} className="btn-edit">
                          Edit
                        </button>
                        <button
                          onClick={() => handleSoftDelete(cat._id)}
                          className="btn-trash"
                        >
                          Move to Trash
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleRestore(cat._id)}
                          className="btn-restore"
                        >
                          Restore
                        </button>
                        <button
                          onClick={() => handleHardDelete(cat._id)}
                          className="btn-hard-delete"
                        >
                          Delete Forever
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!loading && categories.length > 0 && (
        <div className="admin-list-pagination cat-pagination">
          <div>
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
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
              onClick={() => setPage((current) => current + 1)}
            >
              ›
            </button>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="modal-backdrop">
          <div
            className="modal-card cat-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cat-modal-title"
          >
            <div className="cat-modal-header">
              <h2 id="cat-modal-title">
                {editingCategory ? "Edit Category" : "Create Category"}
              </h2>
              <button
                type="button"
                className="cat-modal-close"
                onClick={() => setIsModalOpen(false)}
                disabled={submitting}
                aria-label="Close category form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-group">
                <label>Category Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Electronics"
                  required
                />
              </div>

              <div className="modal-group">
                <label>
                  Category Image {editingCategory && "(Leave empty to keep current)"}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />

                {imagePreview && (
                  <div className="image-preview-wrap">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="image-preview"
                    />
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-cancel"
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button type="submit" className="btn-save" disabled={submitting}>
                  {submitting ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
