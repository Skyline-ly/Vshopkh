import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import "../styles/navbar.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">MyStore</Link>
      </div>

      <div className="navbar-links">
        {/* 1. GUEST (Not logged in) */}
        {!user && (
          <>
            <Link to="/shop">Shop</Link>
            <Link to="/login">Login</Link>
            <Link to="/register" className="nav-btn">Register</Link>
          </>
        )}

        {/* 2. CUSTOMER */}
        {user?.role === "customer" && (
          <>
            <Link to="/shop">Shop</Link>
            <Link to="/orders">My Orders</Link>
            {user.sellerStatus === "none" && (
              <Link to="/become-seller" className="nav-highlight">
                Become a Seller
              </Link>
            )}
            {user.sellerStatus === "pending" && (
              <span className="nav-badge">Seller Pending</span>
            )}
          </>
        )}

        {/* 3. SELLER */}
        {user?.role === "seller" && (
          <>
            <Link to="/seller/dashboard">Seller Dashboard</Link>
            <Link to="/seller/products">My Products</Link>
            <Link to="/seller/orders">Store Orders</Link>
          </>
        )}

        {/* 4. ADMIN */}
        {user?.role === "admin" && (
          <>
            <Link to="/admin/dashboard">Admin Panel</Link>
            <Link to="/admin/users">Manage Users</Link>
            <Link to="/admin/seller-requests">Seller Approvals</Link>
          </>
        )}

        {/* SHARED LOGGED-IN ITEMS */}
        {user && (
          <>
            <Link to="/dashboard">Profile ({user.username})</Link>
            <button onClick={handleLogout} className="nav-logout">
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
