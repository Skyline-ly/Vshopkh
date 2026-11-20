import { useAuth } from "../context/AuthContext";
import AdminNavbar from "./navbar/AdminNavbar";
import CustomerNavbar from "./navbar/CustomerNavbar";
import GuestNavbar from "./navbar/GuestNavbar";
import SellerNavbar from "./navbar/SellerNavbar";

const navbarByRole = {
  customer: CustomerNavbar,
  seller: SellerNavbar,
  admin: AdminNavbar,
};

const Navbar = () => {
  const { user, isAuthenticated } = useAuth();
  const RoleNavbar = isAuthenticated ? navbarByRole[user?.role] : GuestNavbar;
  const Component = RoleNavbar || GuestNavbar;

  return <Component />;
};

export default Navbar;
