import { Outlet } from "react-router-dom";
import SellerNavbar from "../components/navbar/SellerNavbar";

const SellerLayout = () => (
  <>
    <SellerNavbar />
    <Outlet />
  </>
);

export default SellerLayout;
