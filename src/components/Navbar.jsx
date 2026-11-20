import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  if (!isAuthenticated) {
    return (
      <nav className="shop-navbar navbar-guest">
        <div className="navbar-account">
          <Link className="navbar-link" to="/login">Login</Link>
          <Link className="navbar-link" to="/register">Register</Link>
        </div>
      </nav>
    );
  }

  if (user.role === "admin") {
    return (
      <nav className="shop-navbar navbar-admin">
        <Link className="navbar-link" to="/admin/dashboard">Dashboard</Link>
        <Link className="navbar-link" to="/admin/user">Manage Users</Link>
        <Link className="navbar-link" to="/admin/category">
          Manage Categories
        </Link>
        <Link className="navbar-link" to="/admin/attributes">Attributes</Link>
        <Link className="navbar-link" to="/admin/product-types">Product Types</Link>
        <Link className="navbar-link" to="/admin/products/pending">Pending Products</Link>

        <div className="navbar-account">
          <span className="navbar-greeting">Admin: <strong>{user.username}</strong></span>
          <Link className="navbar-link" to="/profile">Profile</Link>
          <button className="navbar-logout" onClick={handleLogout}>Logout</button>
        </div>
      </nav>
    );
  }

  if (user.role === "seller") {
    return (
      <nav className="shop-navbar navbar-seller">
        <Link className="navbar-link" to="/seller/dashboard">Dashboard</Link>
        <Link className="navbar-link" to="/seller/products">My Products</Link>
        <Link className="navbar-link" to="/seller/products/create">Create Product</Link>
        <div className="navbar-account">
          <span className="navbar-greeting">Seller: <strong>{user.username}</strong></span>
          <Link className="navbar-link" to="/profile">Profile</Link>
          <button className="navbar-logout" onClick={handleLogout}>Logout</button>
        </div>
      </nav>
    );
  }

  return (
    <nav className="shop-navbar navbar-customer">
      <Link className="navbar-link" to="/">Home</Link>
      <Link className="navbar-link" to="/products">
        Shop
      </Link>
      <Link className="navbar-link" to="/cart">
        Cart
      </Link>

      {user.sellerStatus !== "pending" &&
        user.sellerStatus !== "approved" &&
        user.sellerStatus !== "suspended" && (
          <Link className="navbar-link" to="/applytoseller">
            Apply to Become a Seller
          </Link>

        )}

      <div className="navbar-account">
        <span className="navbar-greeting">Hello, <strong>{user.username}</strong></span>
        <Link className="navbar-link" to="/profile">Profile</Link>
        <button className="navbar-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
};

export default Navbar;