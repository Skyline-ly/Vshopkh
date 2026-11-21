import { Navigate } from "react-router-dom";
import { useAuth } from "../context/auth";

const roleHomeMap = {
  admin: "/admin/dashboard",
  seller: "/seller/dashboard",
  customer: "/shop",
};

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={roleHomeMap[user.role] || "/login"} replace />;
  }

  return children;
}
