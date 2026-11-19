import { useEffect, useState } from "react";
import {
  createProductType,
  getProductTypes,
  softDeleteProductType,
  getAttributes,
  getAllCategory,
} from "../../api/apiendpoint";

const ManageProductTypes = () => {
  const [list, setList] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: "", category: "", attributes: [] });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const [ptRes, attrRes, catRes] = await Promise.all([
      getProductTypes(),
      getAttributes({ isActive: true }),
      getAllCategory(),
    ]);
    setList(ptRes.data.data || []);
    setAttributes(attrRes.data.data || []);
    setCategories(catRes.data.data || catRes.data || []);
  };

  useEffect(() => { load(); }, []);

  const toggleAttr = (attrId) => {
    setForm((prev) => {
      const exists = prev.attributes.find((a) => a.attribute === attrId);
      if (exists) {
        return { ...prev, attributes: prev.attributes.filter((a) => a.attribute !== attrId) };
      }
      return {
        ...prev,
        attributes: [...prev.attributes, { attribute: attrId, isVariant: false, isRequired: false, sortOrder: prev.attributes.length }],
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
    if (!image) return alert("Image is required");
    setLoading(true);
    const fd = new FormData();
    fd.append("name", form.name);
    fd.append("category", form.category);
    fd.append("attributes", JSON.stringify(form.attributes));
    fd.append("image", image);
    try {
      await createProductType(fd);
      setForm({ name: "", category: "", attributes: [] });
      setImage(null);
      await load();
      alert("Product Type created!");
    } catch (err) {
      alert(err.response?.data?.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 900, margin: "0 auto" }}>
      <h1>Create Product Type</h1>

      <form onSubmit={handleSubmit} style={{ ...card, display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <label>Product Type Name *</label>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required style={{ ...input, width: "100%" }} />
        </div>

        <div>
          <label>Category *</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required style={{ ...input, width: "100%" }}>
            <option value="">Select Category</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>

        <div>
          <label>Image *</label>
          <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} required />
        </div>

        <div>
          <label style={{ fontWeight: 600 }}>Select Attributes</label>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 16, marginTop: 8 }}>
            {attributes.map((attr) => {
              const selected = form.attributes.find((a) => a.attribute === attr._id);
              return (
                <div key={attr._id} style={{ display: "flex", gap: 24, marginBottom: 10, alignItems: "center" }}>
                  <label style={{ minWidth: 140 }}>
                    <input type="checkbox" checked={!!selected} onChange={() => toggleAttr(attr._id)} /> {attr.name}
                  </label>
                  <label>
                    <input type="checkbox" checked={selected?.isVariant || false} disabled={!selected} onChange={() => toggleFlag(attr._id, "isVariant")} /> Variant?
                  </label>
                  <label>
                    <input type="checkbox" checked={selected?.isRequired || false} disabled={!selected} onChange={() => toggleFlag(attr._id, "isRequired")} /> Required?
                  </label>
                </div>
              );
            })}
          </div>
        </div>

        <button type="submit" disabled={loading} style={btnPrimary}>
          {loading ? "Creating..." : "Create Product Type"}
        </button>
      </form>

      <h2 style={{ marginTop: 40 }}>Existing Product Types</h2>
      <table style={table}>
        <thead>
          <tr><th>Name</th><th>Category</th><th>Attributes</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {list.map((pt) => (
            <tr key={pt._id}>
              <td>{pt.name}</td>
              <td>{pt.category?.name}</td>
              <td>{pt.attributes?.length || 0}</td>
              <td>
                <button onClick={() => softDeleteProductType(pt._id).then(load)} style={{ ...btnSmall, background: "#dc2626" }}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const card = { background: "#f8fafc", padding: 20, borderRadius: 8, border: "1px solid #e2e8f0" };
const input = { padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", marginTop: 4 };
const btnPrimary = { padding: "10px 20px", background: "#2563eb", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 };
const btnSmall = { padding: "4px 10px", background: "#3b82f6", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 13 };
const table = { width: "100%", borderCollapse: "collapse", marginTop: 16 };

export default ManageProductTypes;