import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  if (!isAuthenticated) {
    return (
      <nav style={navStyle}>
        <div style={{ marginLeft: "auto", display: "flex", gap: "1rem" }}>
          <Link to="/login" style={linkStyle}>Login</Link>
          <Link to="/register" style={linkStyle}>Register</Link>
        </div>
      </nav>
    );
  }

  if (user.role === "admin") {
    return (
      <nav style={{ ...navStyle, background: "#1e3a5f" }}>
        <Link to="/admin/dashboard" style={linkStyle}>Dashboard</Link>
       <Link to="/admin/user" style={linkStyle}>Manage Users</Link>
        <Link to="/admin/category" style={linkStyle}>
          Manage Categories
        </Link>
        <Link to="/admin/attributes" style={linkStyle}>Attributes</Link>
        <Link to="/admin/product-types" style={linkStyle}>Product Types</Link>
        <Link to="/admin/products/pending" style={linkStyle}>Pending Products</Link>

        <div style={{ marginLeft: "auto", display: "flex", gap: "1rem", alignItems: "center" }}>
          <span>Admin: <strong>{user.username}</strong></span>
          <Link to="/profile" style={linkStyle}>Profile</Link>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </nav>
    );
  }

  if (user.role === "seller") {
    return (
      <nav style={{ ...navStyle, background: "#2d5a27" }}>
        <Link to="/seller/dashboard" style={linkStyle}>Dashboard</Link>
        <Link to="/seller/products" style={linkStyle}>My Products</Link>
        <Link to="/seller/products/create" style={linkStyle}>Create Product</Link>
        <div style={{ marginLeft: "auto", display: "flex", gap: "1rem", alignItems: "center" }}>
          <span>Seller: <strong>{user.username}</strong></span>
          <Link to="/profile" style={linkStyle}>Profile</Link>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </nav>
    );
  }

  return (
    <nav style={{ ...navStyle, background: "#333" }}>
      <Link to="/" style={linkStyle}>Home</Link>
      <Link to="/products" style={linkStyle}>
  Shop
</Link>

      {user.sellerStatus !== "pending" &&
        user.sellerStatus !== "approved" &&
        user.sellerStatus !== "suspended" && (
          <Link to="/applytoseller" style={linkStyle}>
            Apply to Become a Seller
          </Link>
          
        )}

      <div style={{ marginLeft: "auto", display: "flex", gap: "1rem", alignItems: "center" }}>
        <span>Hello, <strong>{user.username}</strong></span>
        <Link to="/profile" style={linkStyle}>Profile</Link>
        <button onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
};

const navStyle = {
  padding: "1rem 1.5rem",
  color: "white",
  display: "flex",
  gap: "1.5rem",
  alignItems: "center",
};

const linkStyle = {
  color: "white",
  textDecoration: "none",
};

export default Navbar;