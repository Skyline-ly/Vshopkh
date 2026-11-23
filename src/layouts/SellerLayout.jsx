import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import "../styles/layouts.css";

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
          <h3>Seller Studio</h3>
          <p>{user?.username}</p>
        </div>

        <nav className="seller-nav">
          <Link to="/seller/dashboard">Dashboard</Link>
          <Link to="/seller/products">My Products</Link>
          <Link to="/seller/products/new">+ New Product</Link>
          <Link to="/seller/orders">Store Orders</Link>
          <Link to="/shop">View Shop</Link>
          <Link to="/seller/deliveries">Shipping Settings</Link>

        </nav>

        <button onClick={handleLogout} className="btn-logout-seller">
          Sign Out
        </button>
      </aside>

      <main className="seller-content">
        <Outlet />
      </main>
    </div>
  );
}
