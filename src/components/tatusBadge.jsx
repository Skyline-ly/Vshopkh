export default function StatusBadge({ product }) {
  if (!product) return null;

  if (product.deletedAt) {
    return <span className="badge badge-muted">Trash</span>;
  }
  if (
    product.isActive === false &&
    ["approved", "published"].includes(product.status)
  ) {
    return <span className="badge badge-muted">Inactive</span>;
  }
  if (product.pendingRevision?.status === "pending") {
    return <span className="badge badge-warn">Revision pending</span>;
  }
  if (product.pendingRevision?.status === "rejected") {
    return <span className="badge badge-danger">Revision rejected</span>;
  }

  const map = {
    draft: "badge-muted",
    pending: "badge-warn",
    approved: "badge-ok",
    published: "badge-ok",
    rejected: "badge-danger",
  };

  return (
    <span className={`badge ${map[product.status] || "badge-muted"}`}>
      {product.status}
    </span>
  );
}
