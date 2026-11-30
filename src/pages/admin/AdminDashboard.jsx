import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  MapPin,
  Package,
  Store,
  Users,
} from "lucide-react";
import { getAdminDashboard } from "../../api/dashboard";

const DASHBOARD_CARDS = [
  {
    key: "totalEarnings",
    label: "Total Earnings",
    icon: CircleDollarSign,
  },
  {
    key: "totalProducts",
    label: "Total Products",
    icon: Package,
  },
  {
    key: "pendingProducts",
    label: "Products Awaiting Confirmation",
    icon: BadgeCheck,
    href: "/admin/products",
  },
  {
    key: "processingOrders",
    label: "Processing Orders",
    icon: Clock3,
  },
  {
    key: "completedOrders",
    label: "Completed Orders",
    icon: CheckCircle2,
  },
  {
    key: "totalCustomers",
    label: "Total Customers",
    icon: Users,
  },
  {
    key: "totalSellers",
    label: "Total Sellers",
    icon: Store,
  },
];

function formatDashboardValue(key, value) {
  const count = Number(value || 0);
  if (key === "totalEarnings") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(count);
  }
  return count.toLocaleString();
}

export default function AdminDashboard() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin-summary"],
    queryFn: getAdminDashboard,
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
          const value = isLoading
            ? "—"
            : isError
              ? "Unavailable"
              : formatDashboardValue(key, data?.[key]);
          const contents = (
            <>
              <span className="admin-dashboard-card-icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className="admin-dashboard-card-label">{label}</span>
              <strong>{value}</strong>
            </>
          );
          const className = `admin-dashboard-card${
            href ? " admin-dashboard-card-link" : ""
          }`;
          const ariaLabel = `${label}: ${value}`;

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
    </div>
  );
}
