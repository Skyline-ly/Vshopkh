import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const Logout = ({ className, onLoggedOut, role }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    onLoggedOut?.();
    navigate("/login");
  };

  return (
    <button
      type="button"
      role={role}
      onClick={handleLogout}
      className={className}
    >
      <LogOut size={16} aria-hidden="true" />
      Logout
    </button>
  );
};

export default Logout;
