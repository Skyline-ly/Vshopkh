import { useQuery } from "@tanstack/react-query";
import { CircleDollarSign, Clock3, Package, ShoppingBag } from "lucide-react";
import { getSellerDashboard } from "../../api/dashboard";
import LoadingSpinner from "../../components/LoadingSpinner";

const CATEGORY_COLORS = [
  "#2dd4bf",
  "#60a5fa",
  "#f59e0b",
  "#a78bfa",
  "#f472b6",
  "#fb7185",
  "#a3e635",
  "#22d3ee",
];

function getCategoryColor(name) {
  let hash = 0;
  for (const character of name) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return CATEGORY_COLORS[hash % CATEGORY_COLORS.length];
}

export default function SellerDashboard() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["seller-dashboard-summary"],
    queryFn: getSellerDashboard,
  });

  const summary = data;
  const categories = summary?.ordersByCategory || [];
  const totalUnits = categories.reduce(
    (total, category) => total + Number(category.units || 0),
    0
  );

  const { slices } = categories.reduce(
    (result, category) => {
      const units = Number(category.units || 0);
      const start = totalUnits
        ? (result.cumulativeUnits / totalUnits) * 100
        : 0;
      const cumulativeUnits = result.cumulativeUnits + units;

      return {
        cumulativeUnits,
        slices: [
          ...result.slices,
          {
            ...category,
            color: getCategoryColor(category.name),
            start,
            end: totalUnits ? (cumulativeUnits / totalUnits) * 100 : 0,
          },
        ],
      };
    },
    { cumulativeUnits: 0, slices: [] }
  );

  const chartBackground = totalUnits
    ? `conic-gradient(${slices
        .map(
          (slice) =>
            `${slice.color} ${slice.start}% ${slice.end}%`
        )
        .join(", ")})`
    : undefined;

  return (
    <section className="seller-dashboard">
      <header className="seller-dashboard__header">
        <div>
          <h1>Seller Overview</h1>
          <p>Track your orders, earnings, products, and category sales.</p>
        </div>
      </header>

      {isError && (
        <div className="seller-dashboard__error" role="alert">
          {error?.response?.data?.message ||
            "Could not load seller dashboard data."}
        </div>
      )}

      <div className="seller-dashboard__stats">
        <article className="seller-dashboard__stat">
          <span className="seller-dashboard__stat-icon">
            <ShoppingBag size={19} aria-hidden="true" />
          </span>
          <div>
            <span className="seller-dashboard__stat-label">
              Total Orders
            </span>
            <strong>
              {isLoading || isError ? "—" : summary?.totalOrders ?? 0}
            </strong>
          </div>
        </article>

        <article className="seller-dashboard__stat">
          <span className="seller-dashboard__stat-icon">
            <CircleDollarSign size={19} aria-hidden="true" />
          </span>
          <div>
            <span className="seller-dashboard__stat-label">
              Total Earnings
            </span>
            <strong>
              {isLoading || isError
                ? "—"
                : `$${Number(summary?.totalEarnings ?? 0).toFixed(2)}`}
            </strong>
            <span className="seller-dashboard__stat-note">
              Product sales, delivery excluded
            </span>
          </div>
        </article>

        <article className="seller-dashboard__stat">
          <span className="seller-dashboard__stat-icon">
            <Package size={19} aria-hidden="true" />
          </span>
          <div>
            <span className="seller-dashboard__stat-label">
              Total Products
            </span>
            <strong>
              {isLoading || isError ? "—" : summary?.totalProducts ?? 0}
            </strong>
          </div>
        </article>

        <article className="seller-dashboard__stat">
          <span className="seller-dashboard__stat-icon">
            <Clock3 size={19} aria-hidden="true" />
          </span>
          <div>
            <span className="seller-dashboard__stat-label">
              Pending Orders
            </span>
            <strong>
              {isLoading || isError ? "—" : summary?.pendingOrders ?? 0}
            </strong>
          </div>
        </article>
      </div>

      <article className="seller-dashboard__category-panel">
        <div className="seller-dashboard__panel-heading">
          <h2>Orders by Category</h2>
          <p>Ordered item quantities, excluding cancelled orders.</p>
        </div>

        {isLoading ? (
          <LoadingSpinner label="Loading category orders" />
        ) : isError ? (
          <p className="seller-dashboard__message">
            Category order data is unavailable.
          </p>
        ) : totalUnits === 0 ? (
          <p className="seller-dashboard__message">
            No ordered items to show yet.
          </p>
        ) : (
          <div className="seller-dashboard__category-content">
            <div
              className="seller-dashboard__donut"
              style={{ background: chartBackground }}
              role="img"
              aria-label={`Ordered items by category: ${slices
                .map((slice) => `${slice.name}, ${slice.units}`)
                .join("; ")}`}
            >
              <div className="seller-dashboard__donut-center">
                <strong>{totalUnits}</strong>
                <span>Items ordered</span>
              </div>
            </div>

            <ul className="seller-dashboard__legend">
              {slices.map((slice) => (
                <li key={slice.name}>
                  <span
                    className="seller-dashboard__legend-swatch"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <span className="seller-dashboard__legend-name">
                    {slice.name}
                  </span>
                  <strong>{slice.units}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </section>
  );
}
