import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import Login from "./components/auth/Login";
import Register from "./components/auth/Register";
import PublicLayout from "./layouts/PublicLayout";
import CustomerLayout from "./layouts/CustomerLayout";
import SellerLayout from "./layouts/SellerLayout";
import AdminLayout from "./layouts/AdminLayout";

import Home from "./pages/Home";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageUsers from "./pages/admin/ManageUsers";
import SellerApplicationDetails from "./pages/admin/SellerApplicationDetails";
import CategoryManagement from "./pages/admin/mangeCategory";
import ManageAttributes from "./pages/admin/ManageAttributes";
import ManageProductTypes from "./pages/admin/ManageProductTypes";
import PendingProducts from "./pages/admin/PendingProducts";
import { ApplyToSeller } from "./pages/customer/ApplyToSeller";
import ProductDetail from "./pages/customer/ProductDetail";
import Shop from "./pages/customer/Shop";
import Cart from "./pages/customer/Cart";
import SellerDashboard from "./pages/seller/SellerDashboard";
import MyProducts from "./pages/seller/MyProducts";
import CreateProductWizard from "./pages/seller/CreateProduct";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/products" element={<Shop />} />
            <Route path="/products/:productId" element={<ProductDetail />} />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedRoles={["customer", "seller", "admin"]}
              />
            }
          >
            <Route element={<PublicLayout />}>
              <Route path="/profile" element={<Profile />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
            <Route element={<CustomerLayout />}>
              <Route path="/cart" element={<Cart />} />
              <Route path="/applytoseller" element={<ApplyToSeller />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["seller"]} />}>
            <Route path="/seller" element={<SellerLayout />}>
              <Route index element={<SellerDashboard />} />
              <Route path="dashboard" element={<SellerDashboard />} />
              <Route path="products" element={<MyProducts />} />
              <Route
                path="products/create"
                element={<CreateProductWizard />}
              />
              <Route
                path="products/:productId/create"
                element={<CreateProductWizard />}
              />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="user" element={<ManageUsers />} />
              <Route path="category" element={<CategoryManagement />} />
              <Route path="attributes" element={<ManageAttributes />} />
              <Route path="product-types" element={<ManageProductTypes />} />
              <Route path="products/pending" element={<PendingProducts />} />
              <Route
                path="applications/:id"
                element={<SellerApplicationDetails />}
              />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
