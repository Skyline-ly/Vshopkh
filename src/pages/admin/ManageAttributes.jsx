import { useEffect, useState } from "react";
import {
  createAttribute,
  getAttributes,
  updateAttribute,
  softDeleteAttribute,
  restoreAttribute,
} from "../../api/apiendpoint";

const ManageAttributes = () => {
  const [attributes, setAttributes] = useState([]);
  const [form, setForm] = useState({ name: "", code: "", inputType: "select" });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const res = await getAttributes();
    setAttributes(res.data.data || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingId) {
        await updateAttribute(editingId, form);
      } else {
        await createAttribute(form);
      }
      setForm({ name: "", code: "", inputType: "select" });
      setEditingId(null);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (attr) => {
    setEditingId(attr._id);
    setForm({ name: attr.name, code: attr.code, inputType: attr.inputType });
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 1000, margin: "0 auto" }}>
      <h1>Manage Attributes</h1>

      <div style={card}>
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <input placeholder="Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required style={input} />
          <input placeholder="Code (optional)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} style={input} />
          <select value={form.inputType} onChange={(e) => setForm({ ...form, inputType: e.target.value })} style={input}>
            <option value="select">Select</option>
            <option value="text">Text</option>
            <option value="color">Color</option>
            <option value="number">Number</option>
          </select>
          <button type="submit" disabled={loading} style={btnPrimary}>
            {editingId ? "Update" : "Create Attribute"}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setForm({ name: "", code: "", inputType: "select" }); }} style={btnSecondary}>
              Cancel
            </button>
          )}
        </form>
      </div>

      <table style={table}>
        <thead>
          <tr>
            <th>Name</th><th>Code</th><th>Type</th><th>Status</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {attributes.map((a) => (
            <tr key={a._id}>
              <td>{a.name}</td>
              <td>{a.code}</td>
              <td>{a.inputType}</td>
              <td>{a.isActive ? "Active" : "Inactive"}</td>
              <td>
                <button onClick={() => startEdit(a)} style={btnSmall}>Edit</button>{" "}
                {a.deletedAt ? (
                  <button onClick={() => restoreAttribute(a._id).then(load)} style={btnSmall}>Restore</button>
                ) : (
                  <button onClick={() => softDeleteAttribute(a._id).then(load)} style={{ ...btnSmall, background: "#dc2626" }}>Delete</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const card = { background: "#f8fafc", padding: 20, borderRadius: 8, marginBottom: 24, border: "1px solid #e2e8f0" };
const input = { padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", minWidth: 160 };
const btnPrimary = { padding: "8px 16px", background: "#2563eb", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" };
const btnSecondary = { padding: "8px 16px", background: "#64748b", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" };
const btnSmall = { padding: "4px 10px", background: "#3b82f6", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 13 };
const table = { width: "100%", borderCollapse: "collapse", background: "#fff" };

export default ManageAttributes;