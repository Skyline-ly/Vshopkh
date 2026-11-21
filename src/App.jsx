import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";

import CustomerLayout from "./layouts/CustomerLayout";
import SellerLayout from "./layouts/SellerLayout";
import AdminLayout from "./layouts/AdminLayout";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import Shop from "./pages/customer/Shop";
import CustomerOrders from "./pages/customer/CustomerOrders";


import SellerDashboard from "./pages/seller/SellerDashboard";
import SellerProducts from "./pages/seller/SellerProducts";
import SellerOrders from "./pages/seller/SellerOrders";

import AdminDashboard from "./pages/admin/AdminDashboard";
import SellerApprovals from "./pages/admin/SellerApprovals";
import ManageUsers from "./pages/admin/ManageUsers";
import AdminCategories from "./pages/admin/CategoryManagement";
import AdminAttributes from "./pages/admin/AdminAttributes";
import BecomeSeller from "./pages/customer/BecomeSeller";
import AdminProductTypes from "./pages/admin/AdminProductTypes";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/" element={<Navigate to="/shop" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* Customer browsing is public; account actions remain protected. */}
          <Route element={<CustomerLayout />}>
            <Route path="/shop" element={<Shop />} />
            <Route
              path="/orders"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <CustomerOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/become-seller"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <BecomeSeller />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* 2. SELLER ROUTES */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["seller"]}>
                <SellerLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/seller/dashboard" element={<SellerDashboard />} />
            <Route path="/seller/products" element={<SellerProducts />} />
            <Route path="/seller/orders" element={<SellerOrders />} />
          </Route>

          {/* 3. ADMIN ROUTES */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/seller-requests" element={<SellerApprovals />} />
            <Route path="/admin/users" element={<ManageUsers />} />
            <Route path="/admin/categories" element={<AdminCategories />} />
            <Route path="/admin/attributes" element={<AdminAttributes />} />
            <Route path="/admin/product-types" element={<AdminProductTypes />} /> 
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
