import { Outlet } from "react-router-dom";
import CustomerNavbar from "../components/navbar/CustomerNavbar";

const CustomerLayout = () => (
  <>
    <CustomerNavbar />
    <Outlet />
  </>
);

export default CustomerLayout;
