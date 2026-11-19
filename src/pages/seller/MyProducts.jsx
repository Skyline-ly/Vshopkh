import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getMyProducts,
  updateProduct,
  softDeleteProduct,
  restoreProduct,
  hardDeleteProduct,
} from "../../api/apiendpoint";

const LIMIT = 10;

const MyProducts = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [isActive, setIsActive] = useState("");
  const [trash, setTrash] = useState(false);
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: LIMIT };
      if (search) params.search = search;
      if (status) params.status = status;
      if (isActive) params.isActive = isActive;
      if (trash) params.trash = true;

      const res = await getMyProducts(params);
      setProducts(res.data.products || []);
      setPagination(
        res.data.pagination || { total: 0, page: 1, totalPages: 1 }
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, isActive, trash]);

  useEffect(() => {
    load();
  }, [load]);

  const resetPageAnd = (fn) => (e) => {
    fn(e.target.value);
    setPage(1);
  };

  const switchTab = (toTrash) => {
    setTrash(toTrash);
    setStatus("");
    setIsActive("");
    setPage(1);
  };

  const run = async (action, successReload = true) => {
    try {
      await action();
      if (successReload) await load();
    } catch (err) {
      alert(err.response?.data?.message || "Action failed");
    }
  };

  const handleSoftDelete = (p) => {
    if (!window.confirm(`Move "${p.name}" to trash?`)) return;
    run(() => softDeleteProduct(p._id));
  };

  const handleRestore = (p) => run(() => restoreProduct(p._id));

  const handleHardDelete = (p) => {
    if (
      !window.confirm(
        `Permanently delete "${p.name}"? This cannot be undone.`
      )
    )
      return;
    run(() => hardDeleteProduct(p._id));
  };

  const handleToggleActive = (p) =>
    run(() => updateProduct(p._id, { isActive: !p.isActive }));

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name || "",
      description: p.description || "",
      isActive: p.isActive !== false,
    });
  };

  const saveEdit = async () => {
    if (!form.name.trim()) return alert("Name is required");
    setSaving(true);
    try {
      const canEdit = ["draft", "rejected"].includes(editing.status);
      const payload = { isActive: form.isActive };
      if (canEdit) {
        payload.name = form.name.trim();
        payload.description = form.description.trim();
      }
      await updateProduct(editing._id, payload);
      setEditing(null);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const canEditContent = (p) =>
  ["draft", "rejected", "approved", "published"].includes(p?.status);


  const openWizard = (p) => {
    navigate(`/seller/products/${p._id}/create`);
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 1100, margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h1>My Products</h1>
        <Link to="/seller/products/create" style={btnPrimary}>
          + Create Product
        </Link>
      </div>

      <div style={{ display: "flex", gap: 8, margin: "16px 0" }}>
        <button
          onClick={() => switchTab(false)}
          style={!trash ? tabActive : tab}
        >
          Products
        </button>
        <button
          onClick={() => switchTab(true)}
          style={trash ? tabActive : tab}
        >
          Trash
        </button>
      </div>

      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <input
          type="search"
          placeholder="Search by product name…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          style={{ ...input, minWidth: 260 }}
        />

        <select
          value={status}
          onChange={resetPageAnd(setStatus)}
          style={input}
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>

        {!trash && (
          <select
            value={isActive}
            onChange={resetPageAnd(setIsActive)}
            style={input}
          >
            <option value="">Active &amp; hidden</option>
            <option value="true">Active only</option>
            <option value="false">Hidden only</option>
          </select>
        )}
      </div>

      {error && <p style={{ color: "#dc2626" }}>{error}</p>}

      <table style={table}>
        <thead>
          <tr>
            <th style={th}>Product</th>
            <th style={th}>Type</th>
            <th style={th}>Status</th>
            <th style={th}>Visibility</th>
            <th style={th}>Variants</th>
            <th style={th}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={6} style={{ ...td, textAlign: "center" }}>
                Loading…
              </td>
            </tr>
          )}

          {!loading && products.length === 0 && (
            <tr>
              <td colSpan={6} style={{ ...td, textAlign: "center" }}>
                {trash
                  ? "Trash is empty."
                  : "No products match your filters."}
              </td>
            </tr>
          )}

          {!loading &&
            products.map((p) => (
              <tr key={p._id}>
                <td style={td}>{p.name}</td>
                <td style={td}>{p.productType?.name || "—"}</td>
                <td style={td}>{p.status}</td>
                <td style={td}>
                  {p.isActive === false ? "Hidden" : "Active"}
                </td>
                <td style={td}>{p.variants?.length || 0}</td>
                <td style={td}>
                  {!trash ? (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 6,
                        alignItems: "center",
                      }}
                    >
                      {/* Full wizard: options + variants */}
                      <button
                        type="button"
                        onClick={() => openWizard(p)}
                        style={btnSmall}
                      >
                        {canEditContent(p) ? "Edit product" : "View product"}
                      </button>

                      {/* Quick name/description/visibility modal */}
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        style={{ ...btnSmall, background: "#0ea5e9" }}
                      >
                        Edit info
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleActive(p)}
                        style={{ ...btnSmall, background: "#64748b" }}
                      >
                        {p.isActive === false ? "Show" : "Hide"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSoftDelete(p)}
                        style={{ ...btnSmall, background: "#f59e0b" }}
                      >
                        Trash
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => handleRestore(p)}
                        style={{ ...btnSmall, background: "#16a34a" }}
                      >
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHardDelete(p)}
                        style={{ ...btnSmall, background: "#dc2626" }}
                      >
                        Delete forever
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
        </tbody>
      </table>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 16,
        }}
      >
        <span>
          {pagination.total} product{pagination.total === 1 ? "" : "s"}
        </span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            style={{ ...btnSmall, opacity: page <= 1 ? 0.5 : 1 }}
          >
            Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            style={{
              ...btnSmall,
              opacity: page >= pagination.totalPages ? 0.5 : 1,
            }}
          >
            Next
          </button>
        </div>
      </div>

      {/* Quick edit modal — name / description / visibility only */}
      {editing && (
        <div style={overlay} onClick={() => setEditing(null)}>
          <div style={modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Edit product info</h2>

            {!canEditContent(editing) && (
              <p style={{ color: "#b45309", fontSize: 14 }}>
                This product is <strong>{editing.status}</strong>. Only
                visibility can be changed here. Use{" "}
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    openWizard(editing);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#2563eb",
                    cursor: "pointer",
                    textDecoration: "underline",
                    padding: 0,
                  }}
                >
                  View product
                </button>{" "}
                for full details.
              </p>
            )}

            {canEditContent(editing) && (
              <p style={{ fontSize: 13, color: "#64748b" }}>
                For options &amp; variants,{" "}
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    openWizard(editing);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#2563eb",
                    cursor: "pointer",
                    textDecoration: "underline",
                    padding: 0,
                  }}
                >
                  open the full editor
                </button>
                .
              </p>
            )}

            <label style={label}>Name</label>
            <input
              value={form.name}
              disabled={!canEditContent(editing)}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              style={{ ...input, width: "100%", boxSizing: "border-box" }}
            />

            <label style={label}>Description</label>
            <textarea
              rows={4}
              value={form.description}
              disabled={!canEditContent(editing)}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              style={{ ...input, width: "100%", boxSizing: "border-box" }}
            />

            <label
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                marginTop: 12,
              }}
            >
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
              />
              Visible (active)
            </label>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 20,
              }}
            >
              <button
                type="button"
                onClick={() => setEditing(null)}
                style={{ ...btnSmall, background: "#64748b" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEdit}
                disabled={saving}
                style={btnSmall}
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const input = {
  padding: "6px 10px",
  borderRadius: 6,
  border: "1px solid #cbd5e1",
};
const btnPrimary = {
  padding: "8px 16px",
  background: "#2563eb",
  color: "#fff",
  borderRadius: 6,
  textDecoration: "none",
};
const btnSmall = {
  padding: "4px 10px",
  background: "#3b82f6",
  color: "#fff",
  border: "none",
  borderRadius: 4,
  cursor: "pointer",
  fontSize: 13,
};
const table = {
  width: "100%",
  borderCollapse: "collapse",
  background: "#fff",
};
const th = {
  textAlign: "left",
  padding: "8px 10px",
  borderBottom: "2px solid #e2e8f0",
};
const td = {
  padding: "8px 10px",
  borderBottom: "1px solid #e2e8f0",
};
const tab = {
  padding: "6px 14px",
  background: "#f1f5f9",
  border: "1px solid #cbd5e1",
  borderRadius: 6,
  cursor: "pointer",
};
const tabActive = {
  ...tab,
  background: "#2563eb",
  color: "#fff",
  borderColor: "#2563eb",
};
const label = {
  display: "block",
  margin: "12px 0 4px",
  fontSize: 14,
  fontWeight: 600,
};
const overlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.4)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 50,
};
const modal = {
  background: "#fff",
  padding: 24,
  borderRadius: 8,
  width: "100%",
  maxWidth: 480,
};

export default MyProducts;
