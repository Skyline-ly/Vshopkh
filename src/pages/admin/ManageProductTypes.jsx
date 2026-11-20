import { useEffect, useState } from "react";
import {
  createProductType,
  getProductTypes,
  updateProductType,
  softDeleteProductType,
  restoreProductType,
  getAttributes,
  getAllCategory,
} from "../../api/apiendpoint";
import "./ManageProductTypes.css";

const ManageProductTypes = () => {
  const [list, setList] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form
  const [form, setForm] = useState({
    name: "",
    category: "",
    attributes: [],
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      const [ptRes, attrRes, catRes] = await Promise.all([
        getProductTypes({
          search,
          isActive: showDeleted ? false : true,
        }),
        getAttributes({ isActive: true }),
        getAllCategory({ isActive: true }),
      ]);

      setList(ptRes.data.data || []);
      setAttributes(attrRes.data.data || []);
      setCategories(catRes.data.data || []);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search, showDeleted]);

  const resetForm = () => {
    setForm({ name: "", category: "", attributes: [] });
    setImage(null);
    setPreview("");
    setEditing(null);
    setModalOpen(false);
  };

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (pt) => {
    setEditing(pt);
    setForm({
      name: pt.name,
      category: pt.category?._id || pt.category,
      attributes: pt.attributes?.map((a) => ({
        attribute: a.attribute?._id || a.attribute,
        isVariant: a.isVariant || false,
        isRequired: a.isRequired || false,
        sortOrder: a.sortOrder || 0,
      })) || [],
    });
    setPreview(pt.image?.url || "");
    setImage(null);
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const toggleAttr = (attrId) => {
    setForm((prev) => {
      const exists = prev.attributes.find((a) => a.attribute === attrId);
      if (exists) {
        return {
          ...prev,
          attributes: prev.attributes.filter((a) => a.attribute !== attrId),
        };
      }
      return {
        ...prev,
        attributes: [
          ...prev.attributes,
          {
            attribute: attrId,
            isVariant: false,
            isRequired: false,
            sortOrder: prev.attributes.length,
          },
        ],
      };
    });
  };

  const toggleFlag = (attrId, flag) => {
    setForm((prev) => ({
      ...prev,
      attributes: prev.attributes.map((a) =>
        a.attribute === attrId ? { ...a, [flag]: !a[flag] } : a
      ),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Product type name is required");
      return;
    }
    if (!form.category) {
      alert("Please select a category");
      return;
    }
    if (!editing && !image) {
      alert("Image is required");
      return;
    }

    const fd = new FormData();
    fd.append("name", form.name.trim());
    fd.append("category", form.category);
    fd.append("attributes", JSON.stringify(form.attributes));
    if (image) fd.append("image", image);

    try {
      setSubmitting(true);

      if (editing) {
        await updateProductType(editing._id, fd);
        alert("Product type updated successfully");
      } else {
        await createProductType(fd);
        alert("Product type created successfully");
      }

      resetForm();
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSoftDelete = async (id) => {
    if (!window.confirm("Move this product type to trash?")) return;
    try {
      await softDeleteProductType(id);
      alert("Product type moved to trash");
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Delete failed");
    }
  };

  const handleRestore = async (id) => {
    try {
      await restoreProductType(id);
      alert("Product type restored successfully");
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Restore failed");
    }
  };

  return (
    <div className="pt-page">
      {/* Header */}
      <div className="pt-header">
        <div>
          <h1>Product Type Management</h1>
          <p>Manage product types and their attributes</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Product Type
        </button>
      </div>

      {/* Toolbar */}
      <div className="pt-toolbar">
        <input
          type="text"
          className="search-input"
          placeholder="Search product types..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="status-select"
          value={showDeleted ? "deleted" : "active"}
          onChange={(e) => setShowDeleted(e.target.value === "deleted")}
        >
          <option value="active">Active Product Types</option>
          <option value="deleted">Trash</option>
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <p className="loading-text">Loading product types...</p>
      ) : list.length === 0 ? (
        <div className="empty-state">
          <h3>{showDeleted ? "Trash is empty" : "No product types found"}</h3>
          <p>
            {showDeleted
              ? "Deleted product types will appear here"
              : "Create your first product type"}
          </p>
        </div>
      ) : (
        <div className="pt-grid">
          {list.map((pt) => (
            <div className="pt-card" key={pt._id}>
              <div className="image-wrapper">
                <img
                  src={pt.image?.url || "https://via.placeholder.com/300x160?text=No+Image"}
                  alt={pt.name}
                  className="pt-image"
                />
                <span className={`status-badge ${pt.isActive ? "active" : "deleted"}`}>
                  {pt.isActive ? "Active" : "In Trash"}
                </span>
              </div>

              <div className="pt-info">
                <h3>{pt.name}</h3>
                <p className="pt-category">
                  Category: <strong>{pt.category?.name || "—"}</strong>
                </p>
                <p className="pt-attrs">
                  Attributes: <strong>{pt.attributes?.length || 0}</strong>
                </p>

                <div className="pt-actions">
                  {pt.isActive ? (
                    <>
                      <button className="btn btn-edit" onClick={() => openEditModal(pt)}>
                        Edit
                      </button>
                      <button
                        className="btn btn-delete"
                        onClick={() => handleSoftDelete(pt._id)}
                      >
                        Move to Trash
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn btn-restore"
                      onClick={() => handleRestore(pt._id)}
                    >
                      Restore
                    </button>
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
          <div className="pt-modal">
            <div className="modal-header">
              <h2>{editing ? "Edit Product Type" : "Create Product Type"}</h2>
              <button className="close-btn" onClick={resetForm}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {/* Name */}
              <div className="form-group">
                <label>Product Type Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. T-Shirt, Smartphone..."
                  required
                />
              </div>

              {/* Category */}
              <div className="form-group">
                <label>Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Image */}
              <div className="form-group">
                <label>Image {editing ? "(optional)" : "*"}</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  required={!editing}
                />
              </div>

              {preview && (
                <div className="preview-wrapper">
                  <img src={preview} alt="Preview" className="image-preview" />
                </div>
              )}

              {/* Attributes */}
              <div className="form-group">
                <label>Select Attributes</label>
                <div className="attributes-box">
                  {attributes.length === 0 ? (
                    <p className="no-attr">No active attributes found</p>
                  ) : (
                    attributes.map((attr) => {
                      const selected = form.attributes.find(
                        (a) => a.attribute === attr._id
                      );
                      return (
                        <div key={attr._id} className="attr-row">
                          <label className="attr-name">
                            <input
                              type="checkbox"
                              checked={!!selected}
                              onChange={() => toggleAttr(attr._id)}
                            />
                            {attr.name}
                          </label>

                          <label className="attr-flag">
                            <input
                              type="checkbox"
                              checked={selected?.isVariant || false}
                              disabled={!selected}
                              onChange={() => toggleFlag(attr._id, "isVariant")}
                            />
                            Variant
                          </label>

                          <label className="attr-flag">
                            <input
                              type="checkbox"
                              checked={selected?.isRequired || false}
                              disabled={!selected}
                              onChange={() => toggleFlag(attr._id, "isRequired")}
                            />
                            Required
                          </label>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-cancel" onClick={resetForm}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting
                    ? "Saving..."
                    : editing
                    ? "Update Product Type"
                    : "Create Product Type"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageProductTypes;