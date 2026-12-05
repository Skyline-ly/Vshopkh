import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Eye, MoreHorizontal, Search } from "lucide-react";
import LoadingSpinner from "../../components/LoadingSpinner";
import {
  getMyProducts,
  setActive,
  softDelete,
  restoreProduct,
  hardDeleteProduct,
  dismissRevision,
} from "../../api/product";
import StatusBadge from "../../components/tatusBadge";
import DateRangeFilter from "../../components/DateRangeFilter";
import "../../styles/sellerFlow.css";

const PRODUCT_TABS = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending" },
  { value: "live", label: "Live" },
  { value: "trash", label: "Trash" },
];

const PRODUCTS_PER_PAGE = 15;

export default function MyProducts() {
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [page, setPage] = useState(1);
  const [errMsg, setErrMsg] = useState("");
  const qc = useQueryClient();

  const params = {};
  if (tab === "trash") params.trash = "true";
  if (tab === "draft") params.status = "draft";
  if (tab === "pending") params.status = "pending";
  if (tab === "live") params.status = "approved";
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const { data, isLoading, error: queryError } = useQuery({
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
  const pageCount = Math.max(
    1,
    Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE)
  );
  const currentPage = Math.min(page, pageCount);
  const pageNumbers = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) =>
      Math.max(1, Math.min(currentPage - 2, pageCount - 4)) + index
  );
  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * PRODUCTS_PER_PAGE,
    currentPage * PRODUCTS_PER_PAGE
  );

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
      <div className="prod-page seller-my-products admin-shop-products">
        <LoadingSpinner label="Loading products" />
      </div>
    );
  }

  return (
    <div className="prod-page seller-my-products admin-shop-products">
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
      </div>

      <div className="aa-filters seller-my-products__search-toolbar">
        <DateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={(value) => {
            setStartDate(value);
            setPage(1);
          }}
          onEndDateChange={(value) => {
            setEndDate(value);
            setPage(1);
          }}
        />
        <label className="aa-search-wrap seller-my-products__search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="aa-search"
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

      <div className="aa-table-panel seller-my-products__list">
        <div className="aa-table-wrap seller-my-products__table-wrap">
          {queryError ? (
            <p className="aa-empty">
              {queryError.response?.data?.message || "Failed to load products."}
            </p>
          ) : !filteredProducts.length ? (
            <p className="aa-empty">
              {searchTerm || startDate || endDate
                ? "No products match your filters."
                : "No products found."}
            </p>
          ) : (
            <table className="aa-table seller-my-products__table">
              <thead>
                <tr>
                  <th scope="col">Product Name</th>
                  <th scope="col">Category / Type</th>
                  <th scope="col">Price Range</th>
                  <th scope="col">Total Stock</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleProducts.map((product) => {
                  const live = ["approved", "published"].includes(product.status);
                  const inactive = live && product.isActive === false;
                  const isTrash = tab === "trash";
                  const revPending =
                    product.pendingRevision?.status === "pending";
                  const revRejected =
                    product.pendingRevision?.status === "rejected";
                  const canEdit =
                    !isTrash &&
                    live &&
                    !inactive;
                  const canContinue =
                    !isTrash &&
                    ["draft", "rejected"].includes(product.status);
                  const canActivate = !isTrash && inactive;
                  const canRestore = isTrash;
                  const isMenuOpen = openMenuId === product._id;

                  return (
                    <tr key={product._id}>
                      <td>
                        <div className="aa-user-name">{product.name}</div>
                        <small className="aa-muted">
                          {product.variants?.length || 0} variant(s)
                        </small>
                      </td>
                      <td>
                        <div>{product.category?.name || "—"}</div>
                        <small className="aa-muted">
                          {product.productType?.name || "—"}
                        </small>
                      </td>
                      <td>
                        {product.minPrice != null
                          ? product.minPrice === product.maxPrice
                            ? `$${product.minPrice}`
                            : `$${product.minPrice} – $${product.maxPrice}`
                          : "—"}
                      </td>
                      <td>{product.totalStock ?? 0}</td>
                      <td>
                        <StatusBadge product={product} />
                        {product.status === "rejected" &&
                          product.rejectionReason && (
                            <small className="seller-my-products__status-note">
                              {product.rejectionReason}
                            </small>
                          )}
                        {revPending && (
                          <small className="seller-my-products__status-note">
                            Revision pending
                          </small>
                        )}
                        {revRejected && (
                          <small className="seller-my-products__status-note">
                            Revision rejected
                          </small>
                        )}
                      </td>
                      <td>
                        <div className="admin-shop-product-actions">
                          {(canEdit || canContinue) && (
                            <Link
                              to={`/seller/products/${product._id}`}
                              className="admin-shop-product-inspect"
                            >
                              <Eye size={14} aria-hidden="true" />
                              {canEdit ? "Edit content" : "Continue setup"}
                            </Link>
                          )}
                          {canActivate && (
                            <button
                              type="button"
                              className="admin-shop-product-inspect seller-my-products__primary-action"
                              onClick={() =>
                                mutateActive.mutate({
                                  id: product._id,
                                  isActive: true,
                                })
                              }
                            >
                              Activate
                            </button>
                          )}
                          {canRestore && (
                            <button
                              type="button"
                              className="admin-shop-product-inspect seller-my-products__primary-action"
                              onClick={() => mutateRestore.mutate(product._id)}
                            >
                              Restore
                            </button>
                          )}
                          <div className="admin-shop-product-more">
                            <button
                              type="button"
                              className="seller-my-products__more-trigger"
                              aria-label={`More actions for ${product.name}`}
                              aria-haspopup="menu"
                              aria-expanded={isMenuOpen}
                              onClick={() =>
                                setOpenMenuId(isMenuOpen ? null : product._id)
                              }
                            >
                              <MoreHorizontal size={16} aria-hidden="true" />
                            </button>
                            {isMenuOpen && (
                              <div
                                className="admin-shop-product-more__menu"
                                role="menu"
                              >
                                {isTrash ? (
                                  <button
                                    type="button"
                                    role="menuitem"
                                    className="seller-my-products__menu-action is-danger"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      if (
                                        window.confirm(
                                          "Permanently delete this product forever?"
                                        )
                                      ) {
                                        mutateHardDelete.mutate(product._id);
                                      }
                                    }}
                                  >
                                    Delete Forever
                                  </button>
                                ) : (
                                  <>
                                    {live && !inactive && (
                                      <Link
                                        to={`/seller/products/${product._id}/stock`}
                                        role="menuitem"
                                        onClick={() => setOpenMenuId(null)}
                                      >
                                        Stock &amp; price
                                      </Link>
                                    )}
                                    {live && !inactive && (
                                      <button
                                        type="button"
                                        role="menuitem"
                                        className="seller-my-products__menu-action"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          mutateActive.mutate({
                                            id: product._id,
                                            isActive: false,
                                          });
                                        }}
                                      >
                                        Deactivate
                                      </button>
                                    )}
                                    {revRejected && (
                                      <button
                                        type="button"
                                        role="menuitem"
                                        className="seller-my-products__menu-action"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          mutateDismiss.mutate(product._id);
                                        }}
                                      >
                                        Dismiss revision
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      role="menuitem"
                                      className="seller-my-products__menu-action is-danger"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        if (
                                          window.confirm(
                                            "Move this product to trash?"
                                          )
                                        ) {
                                          mutateDelete.mutate(product._id);
                                        }
                                      }}
                                    >
                                      Trash
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {!queryError && filteredProducts.length > 0 && (
        <footer className="admin-orders-pagination seller-my-products__pagination">
          <span>
            Page {currentPage} of {pageCount}
          </span>
          <div className="admin-orders-page-buttons">
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              ‹
            </button>
            {pageNumbers.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                aria-current={pageNumber === currentPage ? "page" : undefined}
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage >= pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              ›
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
