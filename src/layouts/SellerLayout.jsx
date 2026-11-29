import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import "../styles/layouts.css";

const NAV = [
  {
    title: "Store",
    items: [
      { to: "/seller/dashboard", label: "Dashboard", end: true },
      { to: "/seller/products", label: "My Products", end: true },
      { to: "/seller/products/new", label: "New Product" },
      { to: "/seller/orders", label: "Orders" },
      { to: "/seller/chat", label: "Messages" },
    ],
  },
  {
    title: "Settings",
    items: [
      { to: "/seller/deliveries", label: "Shipping" },
      { to: "/seller/profile", label: "Profile" },
    ],
  },
];

export default function SellerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="seller-theme">
      <aside className="seller-sidebar">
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
                  className={({ isActive }) =>
                    isActive ? "seller-nav-link active" : "seller-nav-link"
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}

          <div className="seller-nav-group">
            <p className="seller-nav-title">Customer site</p>
            <a
              href="/shop"
              className="seller-nav-link seller-nav-external"
              target="_blank"
              rel="noreferrer"
            >
              View shop ↗
            </a>
          </div>
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="btn-logout-seller"
        >
          Sign out
        </button>
      </aside>

      <main className="seller-content">
        <Outlet />
      </main>
    </div>
  );
}
