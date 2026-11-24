import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import DateRangeFilter from "../../components/DateRangeFilter";
import { getPending } from "../../api/product";

export default function PendingProducts() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["pending-products", startDate, endDate, page],
    queryFn: () =>
      getPending({
        page,
        limit: pageSize,
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }),
  });

  const products = data?.data || [];
  const total = data?.pagination?.total ?? products.length;
  const totalPages = data?.pagination?.totalPages ?? 1;
  const firstResult = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastResult = Math.min(page * pageSize, total);
  const firstVisiblePage = Math.min(
    Math.max(1, page - 2),
    Math.max(1, totalPages - 4)
  );
  const pageNumbers = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => firstVisiblePage + index
  );

  return (
    <div className="prod-page">
      <h1>Pending products</h1>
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
      {isLoading && <p>Loading products…</p>}
      {isError && (
        <p className="alert-error" role="alert">
          {error?.response?.data?.message || "Pending products could not be loaded."}
        </p>
      )}
      {!isLoading && !isError && products.length === 0 && (
        <p className="prod-meta">No products are waiting for review.</p>
      )}
      <div className="prod-list">
        {products.map((product) => (
          <div key={product._id} className="prod-card prod-card-row">
            <div>
              <h3>{product.name}</h3>
              <p className="prod-meta">
                {product.pendingRevision?.status === "pending"
                  ? "Content revision"
                  : "New product"}{" "}
                · {product.seller?.username || product.seller?.email}
              </p>
            </div>
            <Link className="btn btn-primary" to={`/admin/review/${product._id}`}>
              Review
            </Link>
          </div>
        ))}
      </div>
      {!isLoading && !isError && total > 0 && (
        <footer className="ord-pagination">
          <span>
            Showing {firstResult}–{lastResult} of {total} results
          </span>
          <nav aria-label="Pending product pages">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              ‹ Prev
            </button>
            {pageNumbers.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                aria-current={pageNumber === page ? "page" : undefined}
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next ›
            </button>
          </nav>
        </footer>
      )}
    </div>
  );
}
