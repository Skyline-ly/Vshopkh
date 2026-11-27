import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  ChevronDown,
  ExternalLink,
  Eye,
  MoreHorizontal,
  Search,
} from "lucide-react";
import api from "../../api/axios";
import DateRangeFilter from "../../components/DateRangeFilter";
import StatusBadge from "../../components/tatusBadge";
import "../../styles/sellerFlow.css";

const PAGE_SIZE = 15;

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function AdminShopProducts() {
  const { sellerId } = useParams();
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [showDatePresets, setShowDatePresets] = useState(false);

  const {
    data: shopData,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ["admin-shop-products", sellerId, search, startDate, endDate],
    enabled: Boolean(sellerId),
    queryFn: async () => {
      const params = { search };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get(`/product/shops/${sellerId}/products`, { params });
      return res.data.data;
    },
  });

  const shop = shopData?.shop;
  const products = shopData?.products || [];
  const pageCount = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const visibleProducts = products.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );
  const firstResult = products.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastResult = Math.min(page * PAGE_SIZE, products.length);
  const error = queryError
    ? queryError.response?.data?.message || "Failed to load shop products"
    : "";

  const applyDatePreset = (preset) => {
    const end = new Date();
    const start = new Date(end);

    if (preset === "yesterday") {
      start.setDate(start.getDate() - 1);
      end.setDate(end.getDate() - 1);
    } else if (preset === "last7") {
      start.setDate(start.getDate() - 6);
    } else if (preset === "last30") {
      start.setDate(start.getDate() - 29);
    } else if (preset === "month") {
      start.setDate(1);
    }

    setStartDate(toDateInputValue(start));
    setEndDate(toDateInputValue(end));
    setPage(1);
    setShowDatePresets(false);
  };

  return (
    <div className="admin-approvals admin-shop-products">
      <div className="aa-header">
        <div>
          <h1>{shop?.shopName || "Shop Products"}</h1>
          {shop && (
            <p>
              Owner: <strong>{shop.username}</strong> ({shop.email}) ·{" "}
              {shop.businessPhone} · {shop.businessAddress}
            </p>
          )}
        </div>

        <Link
          to="/admin/shops"
          className="btn-aa-cancel"
        >
          ← Back to User Shops
        </Link>
      </div>

      <div className="aa-filters">
        <label className="aa-search-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="aa-search"
            placeholder="Search product in this shop..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search products in this shop"
          />
        </label>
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
        <div className="admin-shop-date-presets">
          <button
            type="button"
            className="admin-shop-date-presets__trigger"
            aria-haspopup="menu"
            aria-expanded={showDatePresets}
            onClick={() => setShowDatePresets((visible) => !visible)}
          >
            <CalendarDays size={14} aria-hidden="true" />
            Date Range
            <ChevronDown size={14} aria-hidden="true" />
          </button>
          {showDatePresets && (
            <div className="admin-shop-date-presets__menu" role="menu">
              {[
                ["today", "Today"],
                ["yesterday", "Yesterday"],
                ["last7", "Last 7 days"],
                ["last30", "Last 30 days"],
                ["month", "This month"],
              ].map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  role="menuitem"
                  onClick={() => applyDatePreset(preset)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && <div className="aa-alert-error">{error}</div>}

      <div className="aa-table-panel">
        <div className="aa-table-wrap">
          {loading ? (
            <p className="aa-empty">Loading shop products...</p>
          ) : products.length === 0 ? (
            <p className="aa-empty">This shop has no products matching this filter.</p>
          ) : (
            <table className="aa-table">
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Category / Type</th>
                  <th>Price Range</th>
                  <th>Total Stock</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleProducts.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="aa-user-name">{p.name}</div>
                      <small className="aa-muted">{p.variants?.length || 0} variant(s)</small>
                    </td>
                    <td>
                      <div>{p.category?.name || "—"}</div>
                      <small className="aa-muted">{p.productType?.name}</small>
                    </td>
                    <td>
                      {p.minPrice != null
                        ? p.minPrice === p.maxPrice
                          ? `$${p.minPrice}`
                          : `$${p.minPrice} – $${p.maxPrice}`
                        : "—"}
                    </td>
                    <td>{p.totalStock ?? 0}</td>
                    <td>
                      <StatusBadge product={p} />
                    </td>
                    <td>
                      <div className="admin-shop-product-actions">
                        <Link
                          to={`/admin/review/${p._id}`}
                          state={{ returnTo: `/admin/shops/${sellerId}` }}
                          className="admin-shop-product-inspect"
                        >
                          <Eye size={14} aria-hidden="true" />
                          Inspect
                        </Link>
                        <details className="admin-shop-product-more">
                          <summary aria-label={`More actions for ${p.name}`}>
                            <MoreHorizontal size={16} aria-hidden="true" />
                          </summary>
                          <div className="admin-shop-product-more__menu">
                            <Link to={`/products/${p._id}`}>
                              <ExternalLink size={14} aria-hidden="true" />
                              View storefront
                            </Link>
                          </div>
                        </details>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && products.length > 0 && (
          <footer className="aa-shops-pagination admin-shop-products__pagination">
            <span>
              Showing {firstResult}–{lastResult} of {products.length} results
            </span>
            <div>
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                ‹ Prev
              </button>
              <span>
                {page}/{pageCount}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={page >= pageCount}
                onClick={() => setPage((current) => current + 1)}
              >
                Next ›
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
