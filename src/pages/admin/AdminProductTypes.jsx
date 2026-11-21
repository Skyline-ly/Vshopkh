
import { useEffect, useState } from "react";
import api from "../../api/axios";
import "../../styles/adminProductType.css";

const PT_BASE = "/product-type";
const CAT_BASE = "/category";
const ATTR_BASE = "/attribute";


export default function AdminProductTypes() {
  const [productTypes, setProductTypes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [allAttributes, setAllAttributes] = useState([]);

  const [tab, setTab] = useState("active");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPt, setEditingPt] = useState(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [selectedAttrs, setSelectedAttrs] = useState([]);
  const [attrToAdd, setAttrToAdd] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Fetch categories and attributes
  const fetchOptions = async () => {
    try {
      const [catRes, attrRes] = await Promise.all([
        api.get(`${CAT_BASE}/getAllCategory`, {
          params: { isActive: "true", limit: 100 },
        }),
        api.get(`${ATTR_BASE}/`, {
          params: { isActive: "true" },
        }),
      ]);

      setCategories(catRes.data.data || []);
      setAllAttributes(attrRes.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load categories and attributes"
      );
    }
  };

  // Fetch product types
  const fetchProductTypes = async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        trash: tab === "trash" ? "true" : "false",
        search,
        page,
        limit: 10,
      };

      if (categoryFilter) {
        params.category = categoryFilter;
      }

      const res = await api.get(`${PT_BASE}/`, { params });

      setProductTypes(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load product types"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptions();
  }, []);

  useEffect(() => {
    fetchProductTypes();
  }, [tab, search, categoryFilter, page]);

  // Create modal
  const openCreateModal = () => {
    setEditingPt(null);
    setName("");
    setCategory(categories[0]?._id || "");
    setImageFile(null);
    setImagePreview("");
    setSelectedAttrs([]);
    setAttrToAdd("");
    setError("");
    setIsModalOpen(true);
  };

  // Edit modal
  const openEditModal = (pt) => {
    setEditingPt(pt);
    setName(pt.name);
    setCategory(pt.category?._id || pt.category || "");
    setImageFile(null);
    setImagePreview(pt.image?.url || "");

    setSelectedAttrs(
      (pt.attributes || []).map((item, idx) => ({
        attribute: item.attribute?._id || item.attribute,
        isRequired: Boolean(item.isRequired),
        isVariant: Boolean(item.isVariant),
        sortOrder: item.sortOrder ?? idx,
      }))
    );

    setAttrToAdd("");
    setError("");
    setIsModalOpen(true);
  };

  // Image selection
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Add attribute
  const handleAddAttribute = () => {
    if (!attrToAdd) return;

    if (
      selectedAttrs.some(
        (a) => String(a.attribute) === String(attrToAdd)
      )
    ) {
      return setError("This attribute is already added.");
    }

    setError("");

    setSelectedAttrs((prev) => [
      ...prev,
      {
        attribute: attrToAdd,
        isRequired: false,
        isVariant: false,
        sortOrder: prev.length,
      },
    ]);

    setAttrToAdd("");
  };

  // Remove attribute
  const handleRemoveAttribute = (attrId) => {
    setSelectedAttrs((prev) =>
      prev
        .filter(
          (a) => String(a.attribute) !== String(attrId)
        )
        .map((item, idx) => ({
          ...item,
          sortOrder: idx,
        }))
    );
  };

  // Toggle attribute flags
  const toggleAttrFlag = (attrId, field) => {
    setSelectedAttrs((prev) =>
      prev.map((item) =>
        String(item.attribute) === String(attrId)
          ? { ...item, [field]: !item[field] }
          : item
      )
    );
  };

  // Get attribute label
  const getAttrLabel = (attrId) => {
    const found = allAttributes.find(
      (a) => String(a._id) === String(attrId)
    );

    return found
      ? `${found.name} (${found.inputType})`
      : attrId;
  };

  // Save product type
  const handleSave = async (e) => {
    e.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess("");

    if (!name.trim() || !category) {
      return setError("Name and category are required.");
    }

    if (!editingPt && !imageFile) {
      return setError("Product type image is required.");
    }

    if (selectedAttrs.length === 0) {
      return setError("Please attach at least one attribute.");
    }

    const formData = new FormData();

    formData.append("name", name.trim());
    formData.append("category", category);
    formData.append("attributes", JSON.stringify(selectedAttrs));

    if (imageFile) {
      formData.append("image", imageFile);
    }

    setSubmitting(true);

    try {
      if (editingPt) {
        await api.put(
          `${PT_BASE}/update/${editingPt._id}`,
          formData
        );

        setSuccess("Product type updated successfully");
      } else {
        await api.post(
          `${PT_BASE}/create`,
          formData
        );

        setSuccess("Product type created successfully");
      }

      setIsModalOpen(false);
      setEditingPt(null);
      setImageFile(null);
      setImagePreview("");

      await fetchProductTypes();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to save product type"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Soft delete
  const handleSoftDelete = async (id) => {
    setError("");
    setSuccess("");

    if (!window.confirm("Move this product type to trash?")) {
      return;
    }

    try {
      const res = await api.delete(`${PT_BASE}/delete/${id}`);

      setSuccess(res.data.message || "Moved to trash");
      await fetchProductTypes();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to move product type to trash"
      );
    }
  };

  // Restore
  const handleRestore = async (id) => {
    setError("");
    setSuccess("");

    try {
      const res = await api.patch(`${PT_BASE}/restore/${id}`);

      setSuccess(
        res.data.message || "Product type restored"
      );

      await fetchProductTypes();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to restore product type"
      );
    }
  };

  return (
    <div className="pt-manager">

      <div className="pt-header">
        <div>
          <h1>Product Type Management</h1>
          <p className="pt-subtitle">
            Map categories to product schemas and variant attributes
          </p>
        </div>

        <button onClick={openCreateModal} className="btn-create">
          + New Product Type
        </button>
      </div>

      {/* Toolbar */}
      <div className="pt-toolbar">
        <div className="pt-tabs">
          <button
            className={tab === "active" ? "tab-btn active" : "tab-btn"}
            onClick={() => {
              setTab("active");
              setPage(1);
            }}
          >
            Active Types
          </button>

          <button
            className={tab === "trash" ? "tab-btn active trash" : "tab-btn"}
            onClick={() => {
              setTab("trash");
              setPage(1);
            }}
          >
            Trash
          </button>
        </div>

        <div className="pt-filters">
          <select
            className="pt-select"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>

            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            className="pt-search"
            placeholder="Search product type..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      {/* Table */}
      <div className="pt-table-wrap">
        {loading ? (
          <p className="pt-empty">Loading product types...</p>
        ) : productTypes.length === 0 ? (
          <p className="pt-empty">
            No {tab} product types found.
          </p>
        ) : (
          <table className="pt-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Name</th>
                <th>Category</th>
                <th>Attributes</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {productTypes.map((pt) => (
                <tr key={pt._id}>
                  <td>
                    {pt.image?.url ? (
                      <img
                        src={pt.image.url}
                        alt={pt.name}
                        className="pt-thumb"
                      />
                    ) : (
                      <span className="pt-empty">No image</span>
                    )}
                  </td>

                  <td>
                    <div className="pt-name">{pt.name}</div>
                    <small className="pt-slug">{pt.slug}</small>
                  </td>

                  <td>
                    <span className="cat-pill">
                      {pt.category?.name || "Unassigned"}
                    </span>
                  </td>

                  <td>
                    <div className="attr-pill-list">
                      {(pt.attributes || []).map((a) => (
                        <span
                          key={a.attribute?._id || a.attribute}
                          className={
                            a.isVariant
                              ? "attr-chip variant"
                              : "attr-chip"
                          }
                          title={
                            a.isVariant
                              ? "Variant Attribute"
                              : "Spec Attribute"
                          }
                        >
                          {a.attribute?.name || "Attr"}
                          {a.isRequired ? "*" : ""}
                          {a.isVariant ? " (Variant)" : ""}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="pt-actions">
                    {tab === "active" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(pt)}
                          className="btn-edit"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSoftDelete(pt._id)}
                          className="btn-delete"
                        >
                          Move to Trash
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRestore(pt._id)}
                        className="btn-restore"
                      >
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-pagination">
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>

          <span>
            Page {page} of {totalPages}
          </span>

          <button
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="pt-modal-backdrop">
          <div className="pt-modal-card">
            <h2>
              {editingPt ? "Edit Product Type" : "Create Product Type"}
            </h2>

            <form onSubmit={handleSave}>
              <div className="pt-form-group">
                <label>Product Type Name</label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Smartphones"
                  required
                />
              </div>

              <div className="pt-form-group">
                <label>Parent Category</label>

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                >
                  <option value="">-- Select Category --</option>

                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-form-group">
                <label>
                  Image {editingPt && "(Leave empty to keep current)"}
                </label>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  required={!editingPt}
                />

                {imagePreview && (
                  <div className="pt-image-preview">
                    <img
                      src={imagePreview}
                      alt="Product type preview"
                      className="pt-preview-img"
                    />
                  </div>
                )}
              </div>

              {/* Attribute Builder */}
              <div className="pt-attribute-builder">
                <h3>Assign Attributes</h3>

                <small>
                  * = Required, Variant = Creates SKU
                </small>

                <div className="pt-add-attribute">
                  <select
                    value={attrToAdd}
                    onChange={(e) => setAttrToAdd(e.target.value)}
                  >
                    <option value="">-- Choose an Attribute --</option>

                    {allAttributes.map((attr) => (
                      <option key={attr._id} value={attr._id}>
                        {attr.name} ({attr.inputType})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleAddAttribute}
                    disabled={!attrToAdd}
                  >
                    + Add
                  </button>
                </div>

                <div className="pt-selected-attributes">
                  {selectedAttrs.length === 0 ? (
                    <p className="pt-empty">
                      No attributes selected yet.
                    </p>
                  ) : (
                    selectedAttrs.map((item) => (
                      <div
                        className="pt-selected-attr"
                        key={item.attribute}
                      >
                        <div className="pt-attr-info">
                          <strong>
                            {getAttrLabel(item.attribute)}
                          </strong>

                          <div className="pt-attr-options">
                            <label>
                              <input
                                type="checkbox"
                                checked={item.isRequired}
                                onChange={() =>
                                  toggleAttrFlag(
                                    item.attribute,
                                    "isRequired"
                                  )
                                }
                              />
                              Required
                            </label>

                            <label>
                              <input
                                type="checkbox"
                                checked={item.isVariant}
                                onChange={() =>
                                  toggleAttrFlag(
                                    item.attribute,
                                    "isVariant"
                                  )
                                }
                              />
                              Variant
                            </label>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveAttribute(item.attribute)
                          }
                          className="btn-remove-attr"
                        >
                          ✕
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-modal-actions">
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
                  {submitting
                    ? "Saving..."
                    : editingPt
                    ? "Update Product Type"
                    : "Save Product Type"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
