import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Eye, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "../../api/axios";
import DateRangeFilter from "../../components/DateRangeFilter";
import LoadingSpinner from "../../components/LoadingSpinner";
import "../../styles/sellerFlow.css";

export default function AdminUserShops() {
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  const {
    data: shopsResult,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: [
      "admin-seller-shops",
      statusFilter,
      search,
      startDate,
      endDate,
      page,
    ],
    queryFn: async () => {
      const params = { search, page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get("/product/shops", { params });
      return res.data.data;
    },
  });

  const shops = shopsResult?.shops || [];
  const pages = shopsResult?.pages || 1;
  const pageNumbers = Array.from(
    { length: Math.min(5, pages) },
    (_, index) => Math.max(1, Math.min(page - 2, pages - 4)) + index
  );
  const error = queryError
    ? queryError.response?.data?.message || "Failed to load user shops"
    : "";
  return (
    <div className="admin-approvals">
      <div className="aa-header">
        <div>
          <h1>Seller Shops &amp; Accounts</h1>
          <p>Manage and monitor all seller profiles, shop names, and products.</p>
        </div>
      </div>

      <div className="aa-toolbar">
        <div className="aa-tabs">
          {[
            { label: "All Shops", val: "" },
            { label: "Active Shops", val: "approved" },
            { label: "Suspended Shops", val: "suspended" },
          ].map((t) => (
            <button
              key={t.label}
              className={statusFilter === t.val ? "aa-tab active" : "aa-tab"}
              onClick={() => {
                setStatusFilter(t.val);
                setPage(1);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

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
        <label className="aa-search-wrap admin-user-shops-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="aa-search"
            placeholder="Search owner username or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search seller username or email"
          />
        </label>
      </div>

      {error && <div className="aa-alert-error">{error}</div>}

      <div className="aa-table-panel">
        <div className="aa-table-wrap">
          {loading ? (
            <LoadingSpinner label="Loading shops" />
          ) : shops.length === 0 ? (
            <p className="aa-empty">No user shops found.</p>
          ) : (
            <table className="aa-table">
              <thead>
                <tr>
                  <th>Shop Name</th>
                  <th>Owner Profile</th>
                  <th>Contact &amp; Address</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {shops.map((shop) => (
                  <tr key={shop._id}>
                    <td>
                      <div className="aa-shop-cell">
                        <span className="aa-shop-avatar" aria-hidden="true">
                          {(shop.shopName || "S").charAt(0).toUpperCase()}
                        </span>
                        <strong className="aa-user-name">{shop.shopName}</strong>
                      </div>
                    </td>

                    <td>
                      <div>{shop.username}</div>
                      <div className="aa-user-email">{shop.email}</div>
                    </td>

                    <td>
                      <div>{shop.businessPhone}</div>
                      <small className="aa-muted">{shop.businessAddress}</small>
                    </td>

                    <td>
                      <strong>{shop.totalProducts ?? 0}</strong> total{" "}
                      <span className="aa-muted">
                        ({shop.liveProducts ?? 0} live)
                      </span>
                    </td>

                    <td>
                      <span className={`status-badge status-${shop.sellerStatus}`}>
                        {shop.sellerStatus}
                      </span>
                    </td>

                    <td>
                      <Link
                        to={`/admin/shops/${shop._id}`}
                        className="aa-view-link"
                        aria-label={`View ${shop.shopName} products`}
                      >
                        <Eye size={15} aria-hidden="true" />
                        View
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {!loading && !error && shops.length > 0 && (
        <footer className="admin-list-pagination">
          <div>
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1 || loading}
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
                disabled={loading}
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              aria-label="Next page"
              disabled={page >= pages || loading}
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