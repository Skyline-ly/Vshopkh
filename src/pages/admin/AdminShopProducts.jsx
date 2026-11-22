import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../api/axios";
import DateRangeFilter from "../../components/DateRangeFilter";
import StatusBadge from "../../components/tatusBadge";
import "../../styles/sellerFlow.css";

export default function AdminShopProducts() {
  const { sellerId } = useParams();
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchShopProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const params = { search };
      if (statusFilter) params.status = statusFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get(`/product/shops/${sellerId}/products`, { params });

      setShop(res.data.data?.shop || null);
      setProducts(res.data.data?.products || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load shop products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShopProducts();
  }, [sellerId, search, statusFilter, startDate, endDate]);

  return (
    <div className="admin-approvals">
      <div className="aa-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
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
          style={{ textDecoration: "none" }}
        >
          ← Back to User Shops
        </Link>
      </div>

        <div className="aa-filters">

        <input
          type="text"
          className="aa-search"
          placeholder="Search product in this shop..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <DateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
        />
      </div>

      {error && <div className="aa-alert-error">{error}</div>}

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
              {products.map((p) => (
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
                    <Link
                      to={`/admin/review/${p._id}`}
                      className="btn-aa-approve"
                      style={{ textDecoration: "none", display: "inline-block" }}
                    >
                      Inspect
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
