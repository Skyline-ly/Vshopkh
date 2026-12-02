import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Menu,
  MessageCircle,
  Package,
  ShoppingBag,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "../context/auth";
import "../styles/layouts.css";
import "../styles/adminTheme.css";
import "../styles/sellerTheme.css";

const NAV = [
  {
    title: "Store",
    items: [
      {
        to: "/seller/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        end: true,
      },
      {
        to: "/seller/products",
        label: "My Products",
        icon: Package,
        end: true,
      },
      { to: "/seller/orders", label: "Orders", icon: ShoppingBag },
      { to: "/seller/chat", label: "Messages", icon: MessageCircle },
    ],
  },
  {
    title: "Settings",
    items: [
      { to: "/seller/deliveries", label: "Shipping", icon: Truck },
      { to: "/seller/profile", label: "Profile", icon: UserRound },
    ],
  },
];

export default function SellerLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const isProductsListPage = location.pathname === "/seller/products";
  const isOrdersListPage = location.pathname === "/seller/orders";
  const isMessagesPage = location.pathname === "/seller/chat";

  useEffect(() => {
    if (!isSidebarOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsSidebarOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen]);

  const handleLogout = async () => {
    setIsSidebarOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <div
      className={`seller-theme admin-theme${
        isProductsListPage ? " seller-theme--products-list" : ""
      }${isOrdersListPage ? " seller-theme--orders-list" : ""
      }${isMessagesPage ? " seller-theme--messages" : ""
      }`}
    >
      <header className="seller-topbar admin-topbar">
        <div className="admin-topbar-left">
          <button
            type="button"
            className="seller-menu-toggle"
            aria-label={isSidebarOpen ? "Close seller menu" : "Open seller menu"}
            aria-controls="seller-sidebar"
            aria-expanded={isSidebarOpen}
            onClick={() => setIsSidebarOpen((open) => !open)}
          >
            {isSidebarOpen ? (
              <X size={19} aria-hidden="true" />
            ) : (
              <Menu size={19} aria-hidden="true" />
            )}
          </button>
          <span className="admin-badge">SELLER</span>
          <span className="admin-topbar-title">Seller Studio</span>
        </div>
        <div className="admin-topbar-right">
          <span className="admin-user-email">{user?.email}</span>
          <span className="admin-user-avatar" aria-hidden="true">
            {(user?.username || user?.email || "S").charAt(0).toUpperCase()}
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

      <button
        type="button"
        className={`seller-sidebar-backdrop${isSidebarOpen ? " is-visible" : ""}`}
        aria-label="Close seller menu"
        aria-hidden={!isSidebarOpen}
        tabIndex={isSidebarOpen ? 0 : -1}
        onClick={() => setIsSidebarOpen(false)}
      />

      <aside
        id="seller-sidebar"
        className={`seller-sidebar${isSidebarOpen ? " is-open" : ""}`}
      >
        <div className="seller-sidebar-header">
          <div>
            <span className="seller-badge">SELLER</span>
            <h3>Seller Studio</h3>
          </div>
          <button
            type="button"
            className="seller-sidebar-close"
            aria-label="Close seller menu"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="seller-brand">
          <span className="seller-badge">SELLER</span>
          <h3>Seller Studio</h3>
          <p>{user?.username || user?.email}</p>
        </div>

        <nav className="seller-nav" aria-label="Seller">
          {NAV.map((group) => (
            <div key={group.title} className="seller-nav-group">
              <p className="seller-nav-title">{group.title}</p>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setIsSidebarOpen(false)}
                  className={({ isActive }) =>
                    isActive ? "seller-nav-link active" : "seller-nav-link"
                  }
                >
                  <item.icon
                    className="seller-nav-icon"
                    size={16}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}

        </nav>

      </aside>

      <main className="seller-content admin-content">
        <Outlet />
      </main>
    </div>
  );
}
