import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  getMyProducts,
  setActive,
  softDelete,
  restoreProduct,
  hardDeleteProduct,
  dismissRevision,
} from "../../api/product";
import StatusBadge from "../../components/tatusBadge";


export default function MyProducts() {
  const [tab, setTab] = useState("all");
  const [errMsg, setErrMsg] = useState("");
  const qc = useQueryClient();

  const params = {};
  if (tab === "trash") params.trash = "true";
  if (tab === "draft") params.status = "draft";
  if (tab === "pending") params.status = "pending";
  if (tab === "live") params.status = "approved";

  const { data, isLoading } = useQuery({
    queryKey: ["my-products", params],
    queryFn: () => getMyProducts(params),
  });

  const products = data?.data || [];

  const handleError = (err) =>
    setErrMsg(err.response?.data?.message || "Action failed");

  const mutateActive = useMutation({
    mutationFn: ({ id, isActive }) => setActive(id, isActive),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["my-products"] });
    },
    onError: handleError,
  });

  const mutateDelete = useMutation({
    mutationFn: (id) => softDelete(id),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["my-products"] });
    },
    onError: handleError,
  });

  const mutateRestore = useMutation({
    mutationFn: (id) => restoreProduct(id),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["my-products"] });
    },
    onError: handleError,
  });

  const mutateHardDelete = useMutation({
    mutationFn: (id) => hardDeleteProduct(id),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["my-products"] });
    },
    onError: handleError,
  });

  const mutateDismiss = useMutation({
    mutationFn: (id) => dismissRevision(id),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["my-products"] });
    },
    onError: handleError,
  });

  if (isLoading) return <div className="prod-page">Loading…</div>;

  return (
    <div className="prod-page">
      <div className="prod-header">
        <h1>My Products</h1>
        <Link className="btn btn-primary" to="/seller/products/new">
          + New product
        </Link>
      </div>

      <div className="prod-tabs">
        {["all", "draft", "pending", "live", "trash"].map((t) => (
          <button
            key={t}
            className={`btn ${tab === t ? "btn-active" : ""}`}
            onClick={() => {
              setTab(t);
              setErrMsg("");
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {errMsg && <div className="alert-error">{errMsg}</div>}

      <div className="prod-list">
        {products.map((p) => {
          const live = ["approved", "published"].includes(p.status);
          const inactive = live && p.isActive === false;
          const revPending = p.pendingRevision?.status === "pending";
          const revRejected = p.pendingRevision?.status === "rejected";

          return (
            <div key={p._id} className="prod-card">
              <div className="prod-card-row">
                <div>
                  <h3 style={{ margin: 0 }}>{p.name}</h3>
                  <p className="prod-meta">
                    {p.productType?.name} ·{" "}
                    {p.minPrice != null ? `$${p.minPrice}` : "—"}
                    {p.maxPrice != null && p.maxPrice !== p.minPrice
                      ? ` – $${p.maxPrice}`
                      : ""}{" "}
                    · Stock: {p.totalStock ?? 0}
                  </p>
                  <StatusBadge product={p} />

                  {p.status === "rejected" && p.rejectionReason && (
                    <p className="msg-danger">
                      Rejected: {p.rejectionReason}
                    </p>
                  )}
                  {revPending && (
                    <p className="msg-warn">
                      Content changes waiting for admin approval. Customers still
                      see the live version.
                    </p>
                  )}
                  {revRejected && (
                    <p className="msg-danger">
                      Revision rejected: {p.pendingRevision.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="prod-actions">
                  {tab !== "trash" &&
                    !inactive &&
                    (p.status === "draft" || p.status === "rejected") && (
                      <Link className="btn" to={`/seller/products/${p._id}`}>
                        Continue setup
                      </Link>
                    )}

                  {tab !== "trash" && live && !inactive && (
                    <>
                      <Link className="btn" to={`/seller/products/${p._id}`}>
                        Edit content
                      </Link>
                      <Link
                        className="btn"
                        to={`/seller/products/${p._id}/stock`}
                      >
                        Stock &amp; price
                      </Link>
                      <button
                        className="btn"
                        onClick={() =>
                          mutateActive.mutate({ id: p._id, isActive: false })
                        }
                      >
                        Deactivate
                      </button>
                    </>
                  )}

                  {tab !== "trash" && inactive && (
                    <button
                      className="btn btn-primary"
                      onClick={() =>
                        mutateActive.mutate({ id: p._id, isActive: true })
                      }
                    >
                      Activate
                    </button>
                  )}

                  {tab !== "trash" && revRejected && (
                    <button
                      className="btn"
                      onClick={() => mutateDismiss.mutate(p._id)}
                    >
                      Dismiss revision
                    </button>
                  )}

                  {tab !== "trash" ? (
                    <button
                      className="btn btn-danger"
                      onClick={() => {
                        if (window.confirm("Move this product to trash?")) {
                          mutateDelete.mutate(p._id);
                        }
                      }}
                    >
                      Trash
                    </button>
                  ) : (
                    <>
                      <button
                        className="btn btn-primary"
                        onClick={() => mutateRestore.mutate(p._id)}
                      >
                        Restore
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Permanently delete this product forever?"
                            )
                          ) {
                            mutateHardDelete.mutate(p._id);
                          }
                        }}
                      >
                        Delete Forever
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {!products.length && <p className="prod-meta">No products found</p>}
      </div>
    </div>
  );
}
