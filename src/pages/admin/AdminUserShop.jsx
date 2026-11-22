import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import DateRangeFilter from "../../components/DateRangeFilter";
import "../../styles/sellerFlow.css";

export default function AdminUserShops() {
  const [shops, setShops] = useState([]);
  const [statusFilter, setStatusFilter] = useState(""); // "" | "approved" | "suspended"
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchShops = async () => {
    setLoading(true);
    setError("");
    try {
      const params = { search, page, limit: 15 };
      if (statusFilter) params.status = statusFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get("/product/shops", { params });
      setShops(res.data.data?.shops || []);
      setPages(res.data.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load user shops");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, [statusFilter, search, page, startDate, endDate]);

  return (
    <div className="admin-approvals">
      <div className="aa-header">
        <div>
          <h1>User Shops</h1>
          <p>View all merchant profiles, shop names, and product counts</p>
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

        <input
          type="text"
          className="aa-search"
          placeholder="Search owner username or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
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
      </div>

      {error && <div className="aa-alert-error">{error}</div>}

      <div className="aa-table-wrap">
        {loading ? (
          <p className="aa-empty">Loading shops...</p>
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
                    <div className="aa-user-name">{shop.shopName}</div>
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
                    <strong>{shop.totalProducts}</strong> total{" "}
                    <span className="aa-muted">({shop.liveProducts} live)</span>
                  </td>

                  <td>
                    <span className={`status-badge status-${shop.sellerStatus}`}>
                      {shop.sellerStatus}
                    </span>
                  </td>

                  <td>
                    <Link
                      to={`/admin/shops/${shop._id}`}
                      className="btn-aa-approve"
                      style={{ textDecoration: "none", display: "inline-block" }}
                    >
                      View Products ({shop.totalProducts})
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <div className="aa-pagination">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}