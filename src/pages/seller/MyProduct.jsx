import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import {
  getMyProducts,
  setActive,
  softDelete,
  restoreProduct,
  hardDeleteProduct,
  dismissRevision,
} from "../../api/product";
import StatusBadge from "../../components/tatusBadge";
import "../../styles/sellerFlow.css";

const PRODUCT_TABS = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending" },
  { value: "live", label: "Live" },
  { value: "trash", label: "Trash" },
];

export default function MyProducts() {
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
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
  const searchTerm = search.trim().toLowerCase();
  const filteredProducts = products.filter((product) => {
    if (!searchTerm) return true;

    return [
      product.name,
      product.category?.name,
      product.productType?.name,
      product.brand?.name,
    ].some((value) => value?.toLowerCase().includes(searchTerm));
  });
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );
  const firstResult =
    filteredProducts.length === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const lastResult = Math.min(currentPage * perPage, filteredProducts.length);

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

  if (isLoading) {
    return (
      <div className="prod-page seller-my-products">
        <p className="seller-my-products__loading">Loading products…</p>
      </div>
    );
  }

  return (
    <div className="prod-page seller-my-products">
      <div className="prod-header">
        <h1>My Products</h1>
        <Link className="btn btn-primary" to="/seller/products/new">
          + New product
        </Link>
      </div>

      <div className="seller-my-products__toolbar">
        <div
          className="seller-my-products__filters"
          role="group"
          aria-label="Filter products by status"
        >
          {PRODUCT_TABS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={
                tab === value
                  ? "seller-my-products__filter active"
                  : "seller-my-products__filter"
              }
              aria-pressed={tab === value}
              onClick={() => {
                setTab(value);
                setPage(1);
                setErrMsg("");
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="seller-my-products__search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search products..."
            aria-label="Search products"
          />
        </label>
      </div>

      {errMsg && <div className="alert-error">{errMsg}</div>}

      <div className="prod-list seller-my-products__list">
        {visibleProducts.map((p) => {
          const live = ["approved", "published"].includes(p.status);
          const inactive = live && p.isActive === false;
          const revPending = p.pendingRevision?.status === "pending";
          const revRejected = p.pendingRevision?.status === "rejected";

          return (
            <div key={p._id} className="prod-card seller-my-products__card">
              <div className="prod-card-row">
                <div className="seller-my-products__details">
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

                <div className="prod-actions seller-my-products__actions">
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
        {!filteredProducts.length && (
          <p className="seller-my-products__empty">
            {searchTerm
              ? "No products match your search."
              : "No products found."}
          </p>
        )}
      </div>

      {filteredProducts.length > 0 && (
        <footer className="seller-my-products__pagination">
          <div className="seller-my-products__page-info">
            <span>
              Showing {firstResult}–{lastResult} of {filteredProducts.length}{" "}
              products
            </span>
            <label>
              Rows per page
              <select
                value={perPage}
                onChange={(event) => {
                  setPerPage(Number(event.target.value));
                  setPage(1);
                }}
              >
                {[10, 15, 25, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="seller-my-products__page-controls">
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              ‹ Prev
            </button>
            <span>
              {currentPage}/{pageCount}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage >= pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              Next ›
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
