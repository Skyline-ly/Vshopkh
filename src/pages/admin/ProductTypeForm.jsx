import { useMemo, useState } from "react";
import api from "../../api/axios";
import AdminSelect from "../../components/AdminSelect";

const PT_BASE = "/product-type";

export default function ProductTypeForm({
  editingPt,
  categories = [],
  allAttributes = [],
  onSuccess,
  onCancel,
}) {
  const [name, setName] = useState(() => editingPt?.name || "");
  const [category, setCategory] = useState(
    () => editingPt?.category?._id || editingPt?.category || ""
  );
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(
    () => editingPt?.image?.url || ""
  );
  const [selectedAttrs, setSelectedAttrs] = useState(() =>
    (editingPt?.attributes || []).map((item, index) => ({
      attribute: String(item.attribute?._id || item.attribute),
      isRequired: Boolean(item.isRequired),
      isVariant: Boolean(item.isVariant),
      sortOrder: item.sortOrder ?? index,
    }))
  );
  const [attrToAdd, setAttrToAdd] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const availableAttributes = useMemo(() => {
    const used = new Set(selectedAttrs.map((a) => a.attribute));
    return allAttributes.filter((a) => !used.has(String(a._id)));
  }, [allAttributes, selectedAttrs]);

  const variantCount = selectedAttrs.filter((a) => a.isVariant).length;

  const getAttrLabel = (attrId) => {
    const found = allAttributes.find((a) => String(a._id) === String(attrId));
    return found ? `${found.name} (${found.inputType})` : attrId;
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    setError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleAddAttribute = () => {
    if (!attrToAdd) return;
    if (selectedAttrs.some((a) => a.attribute === attrToAdd)) {
      setError("This attribute is already added.");
      return;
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

  const handleRemoveAttribute = (attrId) => {
    setSelectedAttrs((prev) =>
      prev
        .filter((a) => a.attribute !== attrId)
        .map((item, idx) => ({ ...item, sortOrder: idx }))
    );
  };

  const toggleAttrFlag = (attrId, field) => {
    setSelectedAttrs((prev) =>
      prev.map((item) =>
        item.attribute === attrId ? { ...item, [field]: !item[field] } : item
      )
    );
  };

  const canSubmit =
    name.trim() &&
    category &&
    selectedAttrs.length > 0 &&
    (editingPt || imageFile || imagePreview);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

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
    if (imageFile) formData.append("image", imageFile);

    setSubmitting(true);
    try {
      if (editingPt) {
        await api.put(`${PT_BASE}/update/${editingPt._id}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        onSuccess("Product type updated successfully");
      } else {
        await api.post(`${PT_BASE}/create`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        onSuccess("Product type created successfully");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save product type");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-form-card">
      <div className="pt-form-header">
        <h2 id="pt-form-title">
          {editingPt ? `Edit: ${editingPt.name}` : "Create New Product Type"}
        </h2>
        <button type="button" onClick={onCancel} className="btn-cancel">
          ✕ Close
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="pt-form-body">
        <section className="pt-section">
          <h3 className="pt-section-title">Basics</h3>
          <div className="pt-form-grid">
            <div className="modal-group">
              <label htmlFor="pt-name">Product type name *</label>
              <input
                id="pt-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Smartphones"
                autoFocus
                required
              />
            </div>

            <div className="modal-group">
              <label htmlFor="pt-category">Parent category *</label>
              <AdminSelect
                id="pt-category"
                value={category}
                onChange={setCategory}
                ariaLabel="Parent category"
                required
                fullWidth
                options={[
                  { value: "", label: "Select category…" },
                  ...categories.map((c) => ({
                    value: c._id,
                    label: c.name,
                  })),
                ]}
              />
            </div>
          </div>
        </section>

        <section className="pt-section">
          <h3 className="pt-section-title">
            Image {!editingPt && "*"}
            {editingPt && (
              <span className="pt-section-hint">Leave empty to keep current</span>
            )}
          </h3>

          <label className="pt-dropzone" htmlFor="pt-image">
            <input
              id="pt-image"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="pt-dropzone-input"
            />
            {imagePreview ? (
              <div className="pt-dropzone-preview">
                <img src={imagePreview} alt="Preview" />
                <span>Click to change image</span>
              </div>
            ) : (
              <div className="pt-dropzone-empty">
                <span className="pt-dropzone-icon">📷</span>
                <span>Drop image here or click to browse</span>
                <span className="pt-dropzone-sub">PNG, JPG</span>
              </div>
            )}
          </label>
        </section>

        <section className="pt-section">
          <div className="attr-builder-header">
            <div>
              <h3 className="pt-section-title">Attributes *</h3>
              <p className="pt-section-desc">
                <strong>Variant</strong> attributes create SKUs (e.g. Color, Size).
                <strong> Required</strong> must be filled when selling.
              </p>
            </div>
          </div>

          <div className="attr-picker-row">
            <AdminSelect
              value={attrToAdd}
              onChange={setAttrToAdd}
              ariaLabel="Choose attribute to add"
              options={[
                {
                  value: "",
                  label: availableAttributes.length
                    ? "Select attribute to add…"
                    : "All attributes added",
                },
                ...availableAttributes.map((attr) => ({
                  value: attr._id,
                  label: `${attr.name} (${attr.inputType})`,
                })),
              ]}
            />
            <button
              type="button"
              onClick={handleAddAttribute}
              className="btn-add-attr"
              disabled={!attrToAdd}
            >
              + Add
            </button>
          </div>

          <div className="attr-builder-list">
            {selectedAttrs.length === 0 ? (
              <p className="attr-builder-empty">
                No attributes yet — add Color, RAM, Size, etc.
              </p>
            ) : (
              <>
                <div className="attr-builder-head">
                  <span>Attribute</span>
                  <span>Required</span>
                  <span>Variant</span>
                  <span className="sr-only">Remove</span>
                </div>
                {selectedAttrs.map((item) => (
                  <div key={item.attribute} className="attr-builder-row">
                    <span className="attr-builder-name">
                      {getAttrLabel(item.attribute)}
                    </span>

                    <label className="chk-label">
                      <input
                        type="checkbox"
                        checked={item.isRequired}
                        onChange={() =>
                          toggleAttrFlag(item.attribute, "isRequired")
                        }
                      />
                      <span>Required</span>
                    </label>

                    <label className="chk-label">
                      <input
                        type="checkbox"
                        checked={item.isVariant}
                        onChange={() =>
                          toggleAttrFlag(item.attribute, "isVariant")
                        }
                      />
                      <span>Variant</span>
                    </label>

                    <button
                      type="button"
                      className="btn-remove-attr"
                      onClick={() => handleRemoveAttribute(item.attribute)}
                      aria-label={`Remove ${getAttrLabel(item.attribute)}`}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>

          {variantCount > 0 && (
            <p className="attr-variant-hint">
              {variantCount} variant attribute
              {variantCount > 1 ? "s" : ""} → sellers will generate combinations
              (SKU matrix).
            </p>
          )}
        </section>

        <div className="modal-actions pt-form-footer">
          <button
            type="button"
            onClick={onCancel}
            className="btn-cancel"
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-save"
            disabled={submitting || !canSubmit}
          >
            {submitting
              ? "Saving…"
              : editingPt
              ? "Update product type"
              : "Create product type"}
          </button>
        </div>
      </form>
    </div>
  );
}