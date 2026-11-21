import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import "../styles/auth.css";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Dashboard</h2>
        <p className="auth-subtitle">You are logged in</p>

        <div className="dashboard-info">
          <p><strong>Username:</strong> {user?.username}</p>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Role:</strong> {user?.role}</p>
          <p><strong>Seller Status:</strong> {user?.sellerStatus}</p>
        </div>

        <button onClick={handleLogout} className="btn-danger">
          Logout
        </button>
      </div>
    </div>
  );
}
