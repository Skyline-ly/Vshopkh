import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { BadgeCheck, MapPin, UserCheck, Users } from "lucide-react";
import api from "../../api/axios";
import { getPending } from "../../api/product";

const DASHBOARD_CARDS = [
  {
    key: "pendingProducts",
    label: "Pending Products",
    icon: BadgeCheck,
    href: "/admin/products",
  },
  {
    key: "pendingSellerApplications",
    label: "Seller requests",
    icon: UserCheck,
  },
  {
    key: "totalUsers",
    label: "Registered users",
    icon: Users,
  },
];

async function getAdminSummary() {
  const [
    usersResponse,
    pendingSellersResponse,
    pendingProductsResponse,
    shopProvinceResponse,
  ] = await Promise.all([
    api.get("/user/getAllUser", { params: { page: 1, limit: 1 } }),
    api.get("/user/getAllUser", {
      params: {
        page: 1,
        limit: 1,
        role: "customer",
        sellerStatus: "pending",
      },
    }),
    getPending({ page: 1, limit: 1 }),
    api.get("/user/admin/shop-province-summary"),
  ]);

  return {
    totalUsers: usersResponse.data.data.total,
    pendingSellerApplications: pendingSellersResponse.data.data.total,
    pendingProducts: pendingProductsResponse.pagination?.total ?? 0,
    totalShops: shopProvinceResponse.data.data.totalShops,
    shopsByProvince: shopProvinceResponse.data.data.shopsByProvince,
  };
}

export default function AdminDashboard() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin-summary"],
    queryFn: getAdminSummary,
  });

  return (
    <div className="admin-dashboard">
      <header className="admin-dashboard-header">
        <div>
          <h1>System Overview</h1>
          <p>Platform activity and items that need your attention.</p>
        </div>
      </header>

      {isError && (
        <div className="admin-dashboard-error" role="alert">
          {error?.response?.data?.message ||
            "Dashboard information could not be loaded. Please try again."}
        </div>
      )}

      <section className="admin-dashboard-cards" aria-label="Platform summary">
        {DASHBOARD_CARDS.map(({ key, label, icon: Icon, href }) => {
          const contents = (
            <>
              <span className="admin-dashboard-card-icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className="admin-dashboard-card-label">{label}</span>
              <strong>{isLoading ? "—" : data?.[key] ?? 0}</strong>
            </>
          );
          const className = `admin-dashboard-card${
            href ? " admin-dashboard-card-link" : ""
          }`;
          const ariaLabel = `${label}: ${isLoading ? "loading" : data?.[key] ?? 0}`;

          return href ? (
            <Link
              key={key}
              className={className}
              to={href}
              aria-label={ariaLabel}
            >
              {contents}
            </Link>
          ) : (
            <div key={key} className={className} aria-label={ariaLabel}>
              {contents}
            </div>
          );
        })}
      </section>

      <section
        className="admin-dashboard-panel admin-dashboard-province-panel"
        aria-labelledby="admin-shop-province-title"
      >
        <div className="admin-dashboard-panel-header">
          <div>
            <h2 id="admin-shop-province-title">
              <MapPin size={16} aria-hidden="true" />
              Shops by province
            </h2>
            <p>
              {isLoading
                ? "Loading shop locations..."
                : `${data?.totalShops ?? 0} approved or suspended shops`}
            </p>
          </div>
        </div>
        {isLoading ? (
          <p className="admin-dashboard-message">Loading province totals...</p>
        ) : data?.shopsByProvince?.length ? (
          <div className="admin-dashboard-province-list">
            {data.shopsByProvince.map(({ province, count }) => {
              const maxCount = data.shopsByProvince[0].count;
              const barWidth = `${Math.max(4, (count / maxCount) * 100)}%`;
              return (
                <div className="admin-dashboard-province-row" key={province}>
                  <div className="admin-dashboard-province-label">
                    <span>{province}</span>
                    <strong>{count}</strong>
                  </div>
                  <div
                    className="admin-dashboard-province-track"
                    role="img"
                    aria-label={`${count} shops in ${province}`}
                  >
                    <span style={{ width: barWidth }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="admin-dashboard-message">No seller shops found.</p>
        )}
      </section>

      <section
        className="admin-dashboard-panel admin-dashboard-quick-links-panel"
        aria-labelledby="admin-quick-links-title"
      >
        <div className="admin-dashboard-panel-header">
          <div>
            <h2 id="admin-quick-links-title">Quick links</h2>
            <p>Manage seller applications and shops.</p>
          </div>
        </div>
        <div className="admin-dashboard-quick-links">
          <Link to="/admin/seller-requests" className="admin-dashboard-link">
            Review seller applications
          </Link>
          <Link to="/admin/shops" className="admin-dashboard-link">
            Manage seller shops
          </Link>
        </div>
      </section>
    </div>
  );
}
