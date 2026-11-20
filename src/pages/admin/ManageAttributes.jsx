import { useEffect, useState } from "react";
import {
  createAttribute,
  getAttributes,
  updateAttribute,
  softDeleteAttribute,
  restoreAttribute,
} from "../../api/apiendpoint";
import "./ManageAttributes.css";

const ManageAttributes = () => {
  const [attributes, setAttributes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);

  const [form, setForm] = useState({
    name: "",
    code: "",
    inputType: "select",
  });
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await getAttributes({
        search,
        isActive: showDeleted ? false : true,
      });
      setAttributes(res.data.data || []);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to load attributes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search, showDeleted]);

  const resetForm = () => {
    setForm({ name: "", code: "", inputType: "select" });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      alert("Attribute name is required");
      return;
    }

    try {
      setSubmitting(true);
      if (editingId) {
        await updateAttribute(editingId, form);
        alert("Attribute updated successfully");
      } else {
        await createAttribute(form);
        alert("Attribute created successfully");
      }
      resetForm();
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (attr) => {
    setEditingId(attr._id);
    setForm({
      name: attr.name,
      code: attr.code,
      inputType: attr.inputType,
    });
  };

  const handleSoftDelete = async (id) => {
    if (!window.confirm("Move this attribute to trash?")) return;
    try {
      await softDeleteAttribute(id);
      alert("Attribute moved to trash");
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Delete failed");
    }
  };

  const handleRestore = async (id) => {
    try {
      await restoreAttribute(id);
      alert("Attribute restored successfully");
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Restore failed");
    }
  };

  return (
    <div className="attr-page">
      {/* Header */}
      <div className="attr-header">
        <div>
          <h1>Attribute Management</h1>
          <p>Manage product attributes (Color, Size, Material...)</p>
        </div>
      </div>

      {/* Form Card */}
      <div className="attr-form-card">
        <h3>{editingId ? "Edit Attribute" : "Create New Attribute"}</h3>
        <form onSubmit={handleSubmit} className="attr-form">
          <input
            type="text"
            placeholder="Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder="Code (optional)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
          />
          <select
            value={form.inputType}
            onChange={(e) => setForm({ ...form, inputType: e.target.value })}
          >
            <option value="select">Select</option>
            <option value="text">Text</option>
            <option value="color">Color</option>
            <option value="number">Number</option>
          </select>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Saving..." : editingId ? "Update" : "Create Attribute"}
          </button>

          {editingId && (
            <button type="button" className="btn btn-cancel" onClick={resetForm}>
              Cancel
            </button>
          )}
        </form>
      </div>

      {/* Toolbar */}
      <div className="attr-toolbar">
        <input
          type="text"
          className="search-input"
          placeholder="Search by name or code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="status-select"
          value={showDeleted ? "deleted" : "active"}
          onChange={(e) => setShowDeleted(e.target.value === "deleted")}
        >
          <option value="active">Active Attributes</option>
          <option value="deleted">Trash</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <p className="loading-text">Loading attributes...</p>
      ) : attributes.length === 0 ? (
        <div className="empty-state">
          <h3>{showDeleted ? "Trash is empty" : "No attributes found"}</h3>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="attr-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {attributes.map((attr) => (
                <tr key={attr._id}>
                  <td>{attr.name}</td>
                  <td>
                    <code>{attr.code}</code>
                  </td>
                  <td>
                    <span className="type-badge">{attr.inputType}</span>
                  </td>
                  <td>
                    <span className={`status-badge ${attr.isActive ? "active" : "deleted"}`}>
                      {attr.isActive ? "Active" : "In Trash"}
                    </span>
                  </td>
                  <td className="actions">
                    {attr.isActive ? (
                      <>
                        <button className="btn btn-edit" onClick={() => startEdit(attr)}>
                          Edit
                        </button>
                        <button
                          className="btn btn-delete"
                          onClick={() => handleSoftDelete(attr._id)}
                        >
                          Move to Trash
                        </button>
                      </>
                    ) : (
                      <button
                        className="btn btn-restore"
                        onClick={() => handleRestore(attr._id)}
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
    </div>
  );
};

export default ManageAttributes;