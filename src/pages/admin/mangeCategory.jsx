


import { useEffect, useState } from "react";

import { createCategory,
  getAllCategory,
  updateCategory,
  softDeleteCategory,
  restoreCategory,
  hardDeleteCategory,} from "../../api/apiendpoint";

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

    if (image) {
      formData.append("image", image);
    }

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
      alert("Category deleted successfully");
      fetchCategories();
    } catch (error) {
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
      <div className="category-header">
        <div>
          <h1>Category Management</h1>
          <p>Manage your product categories</p>
        </div>

        <button className="add-btn" onClick={openCreateModal}>
          + Add Category
        </button>
      </div>

      <div className="category-toolbar">
        <input
          type="text"
          placeholder="Search categories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={showDeleted ? "deleted" : "active"}
          onChange={(e) => setShowDeleted(e.target.value === "deleted")}
        >
          <option value="active">Active Categories</option>
          <option value="deleted">Deleted Categories</option>
        </select>
      </div>

      {loading ? (
        <p className="loading-text">Loading categories...</p>
      ) : categories.length === 0 ? (
        <div className="empty-state">
          <h3>No categories found</h3>
          <p>Try another search or create a new category.</p>
        </div>
      ) : (
        <div className="category-grid">
          {categories.map((category) => (
            <div className="category-card" key={category._id}>
              <img
                src={category.image?.url}
                alt={category.name}
                className="category-image"
              />

              <div className="category-info">
                <h3>{category.name}</h3>

                <span className={
                  category.isActive ? "status-active" : "status-deleted"
                }>
                  {category.isActive ? "Active" : "Deleted"}
                </span>

                <div className="category-actions">
                  {category.isActive ? (
                    <>
                      <button
                        className="edit-btn"
                        onClick={() => openEditModal(category)}
                      >
                        Edit
                      </button>

                      <button
                        className="delete-btn"
                        onClick={() => handleSoftDelete(category._id)}
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="restore-btn"
                        onClick={() => handleRestore(category._id)}
                      >
                        Restore
                      </button>

                      <button
                        className="delete-btn"
                        onClick={() => handleHardDelete(category._id)}
                      >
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

      {modalOpen && (
        <div className="modal-overlay">
          <div className="category-modal">
            <div className="modal-header">
              <h2>
                {editingCategory ? "Edit Category" : "Create Category"}
              </h2>

              <button onClick={resetForm}>✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Category Name</label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter category name"
                required
              />

              <label>Category Image</label>

              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                required={!editingCategory}
              />

              {preview && (
                <img
                  src={preview}
                  alt="Preview"
                  className="image-preview"
                />
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-btn"
                  disabled={submitting}
                >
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
