import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getForReview,
  approveProduct,
  rejectProduct,
  approveRevision,
  rejectRevision,
} from "../../api/product";
import LoadingSpinner from "../../components/LoadingSpinner";
import "../../styles/productReview.css";

function StatusBadge({ product }) {
  const isRev = product?.pendingRevision?.status === "pending";
  const label = isRev ? "Pending Revision" : product?.status || "pending";
  return <span className={`pr-badge pr-${product?.status}`}>{label}</span>;
}

export default function ProductReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const returnTo = location.state?.returnTo || "/admin/shops";

  const [reason, setReason] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [previewImg, setPreviewImg] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-product-review", id],
    queryFn: () => getForReview(id),
  });

  const product = data?.data;
  const pending = product?.pendingRevision;
  const isRevision = pending?.status === "pending";
  const isNew = product?.status === "pending" && !isRevision;

  const onApprove = useMutation({
    mutationFn: () =>
      isRevision ? approveRevision(id) : approveProduct(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pending-products"] });
      qc.invalidateQueries({ queryKey: ["admin-shop-products"] });
      navigate(returnTo);
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to approve product"),
  });

  const onReject = useMutation({
    mutationFn: () =>
      isRevision
        ? rejectRevision(id, reason.trim())
        : rejectProduct(id, reason.trim()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pending-products"] });
      qc.invalidateQueries({ queryKey: ["admin-shop-products"] });
      navigate(returnTo);
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to reject product"),
  });

  if (isLoading) {
    return (
      <div className="pr-page">
        <LoadingSpinner label="Loading product review" />
      </div>
    );
  }
  if (!product) return <div className="pr-page">Product not found.</div>;

  const renderProductSection = (title, sectionData) => {
    const options = sectionData?.options || [];
    const activeVariants = (sectionData?.variants || []).filter(
      (v) => v.isActive !== false
    );

    return (
      <div className="pr-card">
        <h3 className="pr-card-title">{title}</h3>

        <div className="pr-field">
          <span className="pr-label">Product Name</span>
          <div className="pr-value">{sectionData?.name}</div>
        </div>

        <div className="pr-field">
          <span className="pr-label">Description</span>
          <div className="pr-value desc">
            {sectionData?.description || "No description provided."}
          </div>
        </div>

        {options.length > 0 && (
          <div className="pr-field">
            <span className="pr-label">Variations &amp; Photos</span>
            <div className="pr-swatch-grid">
              {options.map((opt) =>
                (opt.values || []).map((val) =>
                  val.image?.url ? (
                    <button
                      key={`${opt.attribute?._id || opt.attribute}-${val.value}`}
                      type="button"
                      className="pr-swatch-item"
                      onClick={() =>
                        setPreviewImg({
                          url: val.image.url,
                          attrName: opt.attribute?.name,
                          label: val.value,
                        })
                      }
                    >
                      <img src={val.image.url} alt={val.value} />
                      <span>{val.value}</span>
                    </button>
                  ) : null
                )
              )}
            </div>
          </div>
        )}

        <div className="pr-field">
          <span className="pr-label">
            Pricing &amp; Inventory Matrix ({activeVariants.length} active)
          </span>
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
                {activeVariants.map((v, idx) => {
                  const comboLabel =
                    (v.combination || [])
                      .map((c) => c.value)
                      .filter(Boolean)
                      .join(" / ") || v.combinationKey;

                  return (
                    <tr key={v._id || idx}>
                      <td>
                        <strong>{comboLabel}</strong>
                      </td>
                      <td>{v.sku || "—"}</td>
                      <td className="pr-price">${Number(v.price).toFixed(2)}</td>
                      <td>
                        <span
                          className={`pr-stock ${
                            Number(v.stock) > 0 ? "in" : "out"
                          }`}
                        >
                          {v.stock} in stock
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="pr-page">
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

        <Link className="btn-pr-back" to={returnTo}>
          ← Back
        </Link>
      </div>

      {errMsg && <div className="pr-alert-error">{errMsg}</div>}

      <div className={`pr-grid ${isRevision ? "two-col" : "one-col"}`}>
        {renderProductSection(
          isNew ? "Submitted Product Details" : "Product Details",
          product
        )}

        {isRevision &&
          renderProductSection("Proposed Revision (Pending)", pending)}
      </div>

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
              disabled={
                !reason.trim() || onReject.isPending || onApprove.isPending
              }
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
