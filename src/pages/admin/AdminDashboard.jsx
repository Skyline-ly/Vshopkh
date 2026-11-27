import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { BadgeCheck, UserCheck, Users } from "lucide-react";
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
  const [usersResponse, pendingSellersResponse, pendingProductsResponse] =
    await Promise.all([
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
    ]);

  return {
    totalUsers: usersResponse.data.data.total,
    pendingSellerApplications: pendingSellersResponse.data.data.total,
    pendingProducts: pendingProductsResponse.pagination?.total ?? 0,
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
        className="admin-dashboard-panel"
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
