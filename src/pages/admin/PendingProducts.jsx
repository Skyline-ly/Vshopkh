import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import DateRangeFilter from "../../components/DateRangeFilter";
import LoadingSpinner from "../../components/LoadingSpinner";
import { getPending } from "../../api/product";

const PAGE_SIZE = 20;

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

export default function PendingProducts() {
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["pending-products", search, startDate, endDate, page],
    queryFn: () =>
      getPending({
        page,
        limit: PAGE_SIZE,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }),
  });

  const products = data?.data || [];
  const total = data?.pagination?.total ?? products.length;
  const totalPages = Math.max(1, data?.pagination?.totalPages ?? 1);
  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) =>
      Math.max(1, Math.min(page - 2, totalPages - 4)) + index
  );

  return (
    <div className="admin-approvals pending-products-page">
      <div className="aa-header">
        <div>
          <h1>Pending Products</h1>
          <p>Review new product submissions and pending revisions.</p>
        </div>
      </div>

      <div className="aa-filters">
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
        <label className="aa-search-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="aa-search"
            placeholder="Search pending products..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            aria-label="Search pending products"
          />
        </label>
      </div>

      {isError && (
        <div className="aa-alert-error" role="alert">
          {error?.response?.data?.message ||
            "Pending products could not be loaded."}
        </div>
      )}

      <div className="aa-table-panel">
        <div className="aa-table-wrap">
          {isLoading ? (
            <LoadingSpinner label="Loading pending products" />
          ) : isError ? null : products.length === 0 ? (
            <p className="aa-empty">No products are waiting for review.</p>
          ) : (
            <table className="aa-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Seller</th>
                  <th>Product Type</th>
                  <th>Submission</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const isRevision =
                    product.pendingRevision?.status === "pending";

                  return (
                    <tr key={product._id}>
                      <td>
                        <div className="aa-user-name">{product.name}</div>
                      </td>
                      <td>
                        {product.seller?.username ||
                          product.seller?.email ||
                          "—"}
                      </td>
                      <td>{product.productType?.name || "—"}</td>
                      <td>
                        <span className="admin-dashboard-status">
                          {isRevision ? "Revision" : "New product"}
                        </span>
                      </td>
                      <td>{formatDate(product.createdAt)}</td>
                      <td>
                        <Link
                          className="aa-view-link"
                          to={`/admin/review/${product._id}`}
                          state={{ returnTo: "/admin/products" }}
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {!isLoading && !isError && total > 0 && (
        <footer className="admin-list-pagination">
          <div>
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              ‹
            </button>
            {pageNumbers.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                aria-label={`Page ${pageNumber}`}
                aria-current={pageNumber === page ? "page" : undefined}
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              aria-label="Next page"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              ›
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
