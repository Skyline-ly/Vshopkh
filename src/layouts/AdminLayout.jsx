import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import "../styles/layouts.css";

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
        <span className="admin-badge">ADMIN PANEL</span>
        <div className="admin-topbar-right">
          <span>{user?.email}</span>
          <button onClick={handleLogout} className="btn-logout-admin">
            Logout
          </button>
        </div>
      </header>

      <div className="admin-body">
                <aside className="admin-sidebar">
          <Link to="/admin/dashboard">Overview</Link>
          <Link to="/admin/seller-requests">Seller Approvals</Link>
          <Link to="/admin/categories">Categories</Link>
          <Link to="/admin/attributes">Attributes</Link>
          <Link to="/admin/product-types">Product Types</Link>
          <Link to="/admin/products">Pending Products</Link>
          <Link to="/admin/shops">User Shops</Link>
          <Link to="/admin/delivery">Delivery Companies</Link>
          <Link to="/admin/orders">Orders</Link>
          <Link to="/admin/payments">Payments</Link>
          <Link to="/admin/profile">My Profile</Link>
        </aside>


        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
