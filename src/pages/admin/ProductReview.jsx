import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getForReview,
  approveProduct,
  rejectProduct,
  approveRevision,
  rejectRevision,
} from "../../api/product";
import StatusBadge from "../../components/tatusBadge";
import "../../styles/productReview.css";

const formatVariantLabel = (v) =>
  (v.combination || []).map((c) => c.value).filter(Boolean).join(" / ") ||
  v.combinationKey;

export default function ProductReview() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();

  const [reason, setReason] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [previewImg, setPreviewImg] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["review", id],
    queryFn: () => getForReview(id),
  });

  const product = data?.data;
  const isNew = product?.status === "pending";
  const isRevision = product?.pendingRevision?.status === "pending";

  const onApprove = useMutation({
    mutationFn: () => (isNew ? approveProduct(id) : approveRevision(id)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pending-products"] });
      nav("/admin/products");
    },
    onError: (err) => {
      setErrMsg(err.response?.data?.message || "Failed to approve");
    },
  });

  const onReject = useMutation({
    mutationFn: () =>
      isNew ? rejectProduct(id, reason) : rejectRevision(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pending-products"] });
      nav("/admin/products");
    },
    onError: (err) => {
      setErrMsg(err.response?.data?.message || "Failed to reject");
    },
  });

  if (isLoading || !product) {
    return <div className="pr-page">Loading product details…</div>;
  }

  const pending = product.pendingRevision;

  const renderProductSection = (title, source, isProposed = false) => {
    const options = source.options || [];
    const variants = source.variants || [];
    const optionSwatches = options.flatMap((opt) =>
      (opt.values || [])
        .filter((v) => v.image?.url)
        .map((v) => ({
          key: v._id || `${opt.attribute?._id}-${v.value}`,
          label: v.value,
          attrName: opt.attribute?.name || "",
          url: v.image.url,
        }))
    );

    return (
      <div className={`pr-card ${isProposed ? "pr-card-proposed" : ""}`}>
        <div className="pr-card-header">
          <span className={`pr-pill ${isProposed ? "proposed" : "live"}`}>
            {title}
          </span>
          <span className="pr-count">{variants.length} Variant(s)</span>
        </div>

        <div className="pr-field-group">
          <label>Product Title</label>
          <div className="pr-title-value">{source.name || product.name}</div>
        </div>

        <div className="pr-field-group">
          <label>Description</label>
          <p className="pr-desc-value">
            {source.description ?? product.description ?? "No description provided."}
          </p>
        </div>

        {optionSwatches.length > 0 && (
          <div className="pr-field-group">
            <label>Option Media (Click to enlarge)</label>
            <div className="pr-gallery">
              {optionSwatches.map((img) => (
                <button
                  type="button"
                  key={img.key}
                  className="pr-swatch-card"
                  onClick={() => setPreviewImg(img)}
                >
                  <img src={img.url} alt={img.label} />
                  <span>{img.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pr-field-group" style={{ marginBottom: 0 }}>
          <label>Pricing &amp; Inventory Matrix</label>
          <div className="pr-table-wrap">
            <table className="pr-table">
              <thead>
                <tr>
                  <th>Variant</th>
                  <th>SKU</th>
                  <th>Price</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {variants.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="pr-empty-cell">
                      No variants configured
                    </td>
                  </tr>
                ) : (
                  variants.map((v, idx) => (
                    <tr key={v._id || idx}>
                      <td className="pr-var-name">{formatVariantLabel(v)}</td>
                      <td>
                        <code className="pr-sku">{v.sku || "—"}</code>
                      </td>
                      <td className="pr-price">${Number(v.price).toFixed(2)}</td>
                      <td>
                        <span
                          className={`pr-stock-pill ${
                            v.stock > 0 ? "in-stock" : "out-stock"
                          }`}
                        >
                          {v.stock} in stock
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="pr-page">
      {/* Top Header */}
      <div className="pr-header">
        <div>
          <div className="pr-title-row">
            <h1>{product.name}</h1>
            <StatusBadge product={product} />
          </div>

          <div className="pr-meta-bar">
            <span>
              <strong>Seller:</strong> {product.seller?.username} (
              {product.seller?.email})
            </span>
            {product.category?.name && (
              <span>
                <strong>Category:</strong> {product.category.name}
              </span>
            )}
            {product.productType?.name && (
              <span>
                <strong>Type:</strong> {product.productType.name}
              </span>
            )}
          </div>
        </div>

        <Link className="btn-pr-back" to="/admin/products">
          ← Back to List
        </Link>
      </div>

      {errMsg && <div className="pr-alert-error">{errMsg}</div>}

      {/* Main Comparison / Single Card Grid */}
      <div className={`pr-grid ${isRevision ? "two-col" : "one-col"}`}>
        {renderProductSection(
          isNew ? "Submitted Product Details" : "Current Live Product",
          product,
          false
        )}

        {isRevision &&
          renderProductSection("Proposed Revision (Pending)", pending, true)}
      </div>

      {/* Moderation Decision Box */}
      {(isNew || isRevision) && (
        <div className="pr-decision-card">
          <h3>Moderation Decision</h3>
          <p className="pr-decision-hint">
            Approve to publish immediately, or enter a clear reason to reject.
          </p>

          <textarea
            rows={3}
            className="pr-textarea"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Write rejection reason here (required only if rejecting)..."
          />

          <div className="pr-decision-actions">
            <button
              type="button"
              className="btn-pr-reject"
              disabled={!reason.trim() || onReject.isPending || onApprove.isPending}
              onClick={() => onReject.mutate()}
            >
              {onReject.isPending ? "Rejecting…" : "Reject Submission"}
            </button>

            <button
              type="button"
              className="btn-pr-approve"
              disabled={onApprove.isPending || onReject.isPending}
              onClick={() => onApprove.mutate()}
            >
              {onApprove.isPending ? "Approving…" : "Approve & Publish"}
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {previewImg && (
        <div className="pr-lightbox" onClick={() => setPreviewImg(null)}>
          <div
            className="pr-lightbox-content"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={previewImg.url} alt={previewImg.label} />
            <div className="pr-lightbox-footer">
              <span>
                {previewImg.attrName ? `${previewImg.attrName}: ` : ""}
                <strong>{previewImg.label}</strong>
              </span>
              <button
                type="button"
                className="btn-pr-back"
                onClick={() => setPreviewImg(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
