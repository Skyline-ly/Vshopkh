import { useEffect, useState } from "react";
import {
  getPendingProducts,
  getProductForReview,
  approveProduct,
  rejectProduct,
} from "../../api/apiendpoint";

const PendingProducts = () => {
  const [products, setProducts] = useState([]);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [rejectId, setRejectId] = useState(null);
  const [reason, setReason] = useState("");

  const load = async () => {
    const res = await getPendingProducts();
    setProducts(res.data.data || []);
  };

  useEffect(() => {
    load();
  }, []);

  const openDetail = async (id) => {
    setDetailLoading(true);
    setDetail({ _id: id });
    try {
      const res = await getProductForReview(id);
      setDetail(res.data.data);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to load product");
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApprove = async (id) => {
    if (!window.confirm("Approve this product?")) return;
    await approveProduct(id);
    setDetail(null);
    await load();
  };

  const handleReject = async () => {
    if (!reason.trim()) return alert("Reason is required");
    await rejectProduct(rejectId, reason);
    setRejectId(null);
    setReason("");
    setDetail(null);
    await load();
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 1100, margin: "0 auto" }}>
      <h1>Manage Products – Pending</h1>

      {products.length === 0 && <p>No pending products.</p>}

      {products.map((p) => (
        <div key={p._id} style={{ ...card, marginBottom: 16 }}>
          <h3>{p.name}</h3>
          <p>
            Seller: {p.seller?.name || p.seller?.username} ({p.seller?.email})
          </p>
          <p>Type: {p.productType?.name}</p>
          <p>Variants: {p.variants?.length || 0}</p>
          <div style={{ marginTop: 12 }}>
            <button
              onClick={() => openDetail(p._id)}
              style={{ ...btnSecondary, marginRight: 8 }}
            >
              View Details
            </button>
            <button
              onClick={() => handleApprove(p._id)}
              style={{ ...btnPrimary, marginRight: 8 }}
            >
              Approve
            </button>
            <button
              onClick={() => setRejectId(p._id)}
              style={{ ...btnPrimary, background: "#dc2626" }}
            >
              Reject
            </button>
          </div>
        </div>
      ))}

      {detail && (
        <div style={modalOverlay}>
          <div style={{ ...modal, width: 900, maxHeight: "90vh", overflowY: "auto" }}>
            {detailLoading || !detail.name ? (
              <p>Loading...</p>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <h2 style={{ margin: 0 }}>{detail.name}</h2>
                  <button onClick={() => setDetail(null)} style={btnSecondary}>
                    Close
                  </button>
                </div>

                <div style={section}>
                  <p><b>Seller:</b> {detail.seller?.name || detail.seller?.username} ({detail.seller?.email})</p>
                  <p><b>Product type:</b> {detail.productType?.name}</p>
                  <p><b>Category:</b> {detail.category?.name || "-"}</p>
                  <p><b>Status:</b> {detail.status}</p>
                  <p><b>Price range:</b> {detail.minPrice ?? "-"} – {detail.maxPrice ?? "-"}</p>
                  <p><b>Total stock:</b> {detail.totalStock ?? 0}</p>
                  <p><b>Description:</b></p>
                  <p style={{ whiteSpace: "pre-wrap" }}>
                    {detail.description || "No description"}
                  </p>
                </div>

                <div style={section}>
                  <h3>Options</h3>
                  {detail.options?.length ? (
                    detail.options.map((opt) => (
                      <div key={opt.attribute?._id} style={{ marginBottom: 12 }}>
                        <b>{opt.attribute?.name}</b>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
                          {opt.values.map((v) => (
                            <span key={v._id} style={chip}>
                              {v.image?.url && (
                                <img
                                  src={v.image.url}
                                  alt={v.value}
                                  style={{ width: 28, height: 28, objectFit: "cover", borderRadius: 4, marginRight: 6 }}
                                />
                              )}
                              {v.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p>No options.</p>
                  )}
                </div>

                <div style={section}>
                  <h3>Variants ({detail.variants?.length || 0})</h3>
                  {detail.variants?.length ? (
                    <div style={{ overflowX: "auto" }}>
                      <table style={table}>
                        <thead>
                          <tr>
                            <th style={th}>Image</th>
                            <th style={th}>Combination</th>
                            <th style={th}>SKU</th>
                            <th style={th}>Price</th>
                            <th style={th}>Compare at</th>
                            <th style={th}>Stock</th>
                            <th style={th}>Active</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detail.variants.map((v) => (
                            <tr key={v._id}>
                              <td style={td}>
                                {v.image?.url ? (
                                  <img
                                    src={v.image.url}
                                    alt=""
                                    style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 4 }}
                                  />
                                ) : "-"}
                              </td>
                              <td style={td}>
                                {v.combination
                                  .map((c) => `${c.attribute?.name || ""}: ${c.value}`)
                                  .join(" / ")}
                              </td>
                              <td style={td}>{v.sku || "-"}</td>
                              <td style={td}>{v.price}</td>
                              <td style={td}>{v.compareAtPrice ?? "-"}</td>
                              <td style={td}>{v.stock}</td>
                              <td style={td}>{v.isActive ? "Yes" : "No"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p>No variants.</p>
                  )}
                </div>

                <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 20 }}>
                  <button
                    onClick={() => setRejectId(detail._id)}
                    style={{ ...btnPrimary, background: "#dc2626" }}
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleApprove(detail._id)}
                    style={{ ...btnPrimary, background: "#16a34a" }}
                  >
                    Approve
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {rejectId && (
        <div style={{ ...modalOverlay, zIndex: 60 }}>
          <div style={modal}>
            <h3>Reject Product</h3>
            <textarea
              placeholder="Rejection reason..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }}
            />
            <div style={{ display: "flex", gap: 12, marginTop: 16, justifyContent: "flex-end" }}>
              <button
                onClick={() => { setRejectId(null); setReason(""); }}
                style={btnSecondary}
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                style={{ ...btnPrimary, background: "#dc2626" }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const card = { background: "#f8fafc", padding: 20, borderRadius: 8, border: "1px solid #e2e8f0" };
const btnPrimary = { padding: "8px 16px", background: "#2563eb", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" };
const btnSecondary = { padding: "8px 16px", background: "#64748b", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" };
const modalOverlay = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 };
const modal = { background: "#fff", padding: 24, borderRadius: 12, width: 400, maxWidth: "90%" };
const section = { marginTop: 20, paddingTop: 12, borderTop: "1px solid #e2e8f0" };
const chip = { display: "inline-flex", alignItems: "center", padding: "4px 10px", background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: 999 };
const table = { width: "100%", borderCollapse: "collapse", fontSize: 14 };
const th = { textAlign: "left", padding: 8, background: "#f1f5f9", border: "1px solid #e2e8f0" };
const td = { padding: 8, border: "1px solid #e2e8f0" };

export default PendingProducts;