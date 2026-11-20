import { Outlet } from "react-router-dom";
import AdminNavbar from "../components/navbar/AdminNavbar";

const AdminLayout = () => (
  <>
    <AdminNavbar />
    <Outlet />
  </>
);

export default AdminLayout;
