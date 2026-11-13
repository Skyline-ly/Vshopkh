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
        <Link to="/" style={linkStyle}>Home</Link>
        <div style={{ marginLeft: "auto", display: "flex", gap: "1rem", alignItems: "center" }}>
          <span>Seller: <strong>{user.username}</strong></span>
          <Link to="/profile" style={linkStyle}>Profile</Link>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </nav>
    );
  }

if(user.role==="customer")
 
  return (
    <nav style={{ ...navStyle, background: "#333" }}>
      <Link to="/" style={linkStyle}>Home</Link>

      {user.sellerStatus !== "pending" &&
       user.sellerStatus !== "approved" &&
       user.sellerStatus !== "suspended" && (
        <Link to="/applytoseller" style={linkStyle}>
          Apply to Become a Seller
        </Link>
      )}

      <div style={{
        marginLeft: "auto",
        display: "flex",
        gap: "1rem",
        alignItems: "center"
      }}>
        <span>Hello, <strong>{user.username}</strong></span>
        <Link to="/profile" style={linkStyle}>Profile</Link>
        <button onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );

};

// Styles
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