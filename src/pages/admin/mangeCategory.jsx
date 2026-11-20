import { useEffect, useState } from "react";
import {
  createCategory,
  getAllCategory,
  updateCategory,
  softDeleteCategory,
  restoreCategory,
  hardDeleteCategory,
} from "../../api/apiendpoint";
import "./CategoryManagement.css";

const CategoryManagement = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [name, setName] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await getAllCategory({
        search,
        isActive: showDeleted ? false : true,
      });
      setCategories(res.data.data || []);
    } catch (error) {
      alert(error.response?.data?.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [search, showDeleted]);

  const resetForm = () => {
    setName("");
    setImage(null);
    setPreview("");
    setEditingCategory(null);
    setModalOpen(false);
  };

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setName(category.name);
    setPreview(category.image?.url || "");
    setImage(null);
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      alert("Category name is required");
      return;
    }

    if (!editingCategory && !image) {
      alert("Please select a category image");
      return;
    }

    const formData = new FormData();
    formData.append("name", name.trim());
    if (image) formData.append("image", image);

    try {
      setSubmitting(true);

      if (editingCategory) {
        await updateCategory(editingCategory._id, formData);
        alert("Category updated successfully");
      } else {
        await createCategory(formData);
        alert("Category created successfully");
      }

      resetForm();
      fetchCategories();
    } catch (error) {
      alert(error.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSoftDelete = async (id) => {
    if (!window.confirm("Move this category to trash?")) return;

    try {
      await softDeleteCategory(id);
      alert("Category moved to trash");
      fetchCategories();
    } catch (error) {
      // This will show the backend message about product types
      alert(error.response?.data?.message || "Delete failed");
    }
  };

  const handleRestore = async (id) => {
    try {
      await restoreCategory(id);
      alert("Category restored successfully");
      fetchCategories();
    } catch (error) {
      alert(error.response?.data?.message || "Restore failed");
    }
  };

  const handleHardDelete = async (id) => {
    if (!window.confirm("Permanently delete this category? This cannot be undone.")) return;

    try {
      await hardDeleteCategory(id);
      alert("Category permanently deleted");
      fetchCategories();
    } catch (error) {
      alert(error.response?.data?.message || "Permanent delete failed");
    }
  };

  return (
    <div className="category-page">
      {/* Header */}
      <div className="category-header">
        <div>
          <h1>Category Management</h1>
          <p>Manage your product categories</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Category
        </button>
      </div>

      {/* Toolbar */}
      <div className="category-toolbar">
        <input
          type="text"
          className="search-input"
          placeholder="Search categories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="status-select"
          value={showDeleted ? "deleted" : "active"}
          onChange={(e) => setShowDeleted(e.target.value === "deleted")}
        >
          <option value="active">Active Categories</option>
          <option value="deleted">Trash</option>
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <p className="loading-text">Loading categories...</p>
      ) : categories.length === 0 ? (
        <div className="empty-state">
          <h3>{showDeleted ? "Trash is empty" : "No categories found"}</h3>
          <p>{showDeleted ? "Deleted categories will appear here" : "Create your first category"}</p>
        </div>
      ) : (
        <div className="category-grid">
          {categories.map((category) => (
            <div className="category-card" key={category._id}>
              <div className="image-wrapper">
                <img
                  src={category.image?.url}
                  alt={category.name}
                  className="category-image"
                />
                <span className={`status-badge ${category.isActive ? "active" : "deleted"}`}>
                  {category.isActive ? "Active" : "In Trash"}
                </span>
              </div>

              <div className="category-info">
                <h3>{category.name}</h3>

                <div className="category-actions">
                  {category.isActive ? (
                    <>
                      <button className="btn btn-edit" onClick={() => openEditModal(category)}>
                        Edit
                      </button>
                      <button className="btn btn-delete" onClick={() => handleSoftDelete(category._id)}>
                        Move to Trash
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="btn btn-restore" onClick={() => handleRestore(category._id)}>
                        Restore
                      </button>
                      <button className="btn btn-danger" onClick={() => handleHardDelete(category._id)}>
                        Delete Permanently
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="category-modal">
            <div className="modal-header">
              <h2>{editingCategory ? "Edit Category" : "Create Category"}</h2>
              <button className="close-btn" onClick={resetForm}>✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Category Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter category name"
                  required
                />
              </div>

              <div className="form-group">
                <label>Category Image {editingCategory ? "(optional)" : "*"}</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  required={!editingCategory}
                />
              </div>

              {preview && (
                <div className="preview-wrapper">
                  <img src={preview} alt="Preview" className="image-preview" />
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-cancel" onClick={resetForm}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting
                    ? "Saving..."
                    : editingCategory
                    ? "Update Category"
                    : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryManagement;