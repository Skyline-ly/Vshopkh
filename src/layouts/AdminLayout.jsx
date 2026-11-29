import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  ClipboardCheck,
  CreditCard,
  Folder,
  LayoutDashboard,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Tags,
  Truck,
  UserCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "../context/auth";
import "../styles/layouts.css";
import "../styles/adminTheme.css";

const NAV = [
  {
    title: "Overview",
    items: [
      {
        to: "/admin/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Catalog",
    items: [
      { to: "/admin/categories", label: "Categories", icon: Tags },
      { to: "/admin/product-types", label: "Product Types", icon: Folder },
      {
        to: "/admin/attributes",
        label: "Attributes",
        icon: SlidersHorizontal,
      },
      { to: "/admin/brand", label: "Brands", icon: BadgeCheck },
      {
        to: "/admin/products",
        label: "Pending Products",
        icon: ClipboardCheck,
      },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        to: "/admin/orders",
        label: "Orders",
        icon: ShoppingBag,
      },
      {
        to: "/admin/payments",
        label: "Payments & Payouts",
        icon: CreditCard,
      },
      {
        to: "/admin/delivery",
        label: "Delivery Companies",
        icon: Truck,
      },
    ],
  },
  {
    title: "Users",
    items: [
      {
        to: "/admin/seller-requests",
        label: "Seller Approvals",
        icon: UserCheck,
      },
      { to: "/admin/shops", label: "Seller Shops", icon: Store },
    ],
  },
  {
    title: "Account",
    items: [{ to: "/admin/profile", label: "My Profile", icon: UserRound }],
  },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="admin-theme">
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <span className="admin-badge">ADMIN</span>
          <span className="admin-topbar-title">Control panel</span>
        </div>
        <div className="admin-topbar-right">
          <span className="admin-user-email">{user?.email}</span>
          <span className="admin-user-avatar" aria-hidden="true">
            {(user?.username || user?.email || "A").charAt(0).toUpperCase()}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-logout-admin"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="admin-body">
        <aside className="admin-sidebar">
          <nav className="admin-nav" aria-label="Admin">
            {NAV.map((group) => (
              <div key={group.title} className="admin-nav-group">
                <p className="admin-nav-title">{group.title}</p>
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      isActive ? "admin-nav-link active" : "admin-nav-link"
                    }
                  >
                    <item.icon
                      className="admin-nav-icon"
                      size={16}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
        </aside>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
