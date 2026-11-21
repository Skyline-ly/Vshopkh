import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import "../styles/layouts.css";

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="customer-theme">
      <header className="customer-navbar">
        <Link to="/shop" className="customer-logo">MyStore</Link>

        <nav className="customer-links">
          <Link to="/shop">Shop</Link>

          {user ? (
            <>
              {user.role === "customer" && (
                <>
                  <Link to="/orders">My Orders</Link>
                  {user.sellerStatus === "none" && (
                    <Link to="/become-seller" className="become-seller-pill">
                      Become a Seller
                    </Link>
                  )}
                  {user.sellerStatus === "pending" && (
                    <span className="status-pill-pending">Seller Pending</span>
                  )}
                </>
              )}
              <Link to="/dashboard">Profile</Link>
              <span className="customer-user">Hi, {user.username}</span>
              <button onClick={handleLogout} className="btn-logout-customer">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register" className="become-seller-pill">Register</Link>
            </>
          )}
        </nav>
      </header>

      <main className="customer-content">
        <Outlet />
      </main>
    </div>
  );
}
