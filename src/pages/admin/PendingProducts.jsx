import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import DateRangeFilter from "../../components/DateRangeFilter";
import { getPending } from "../../api/product";

export default function PendingProducts() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["pending-products", startDate, endDate],
    queryFn: () =>
      getPending({
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }),
  });

  const products = data?.data || [];

  return (
    <div className="prod-page">
      <h1>Pending products</h1>
      <DateRangeFilter
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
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
    </div>
  );
}
