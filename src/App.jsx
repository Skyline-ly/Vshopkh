import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import ProfilePage from "./components/ProfilePage";

import CustomerLayout from "./layouts/CustomerLayout";
import SellerLayout from "./layouts/SellerLayout";
import AdminLayout from "./layouts/AdminLayout";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import Home from "./pages/customer/Home";
import Catalog from "./pages/customer/Catalog";
import ProductDetail from "./pages/customer/ProductDetail";
import CartPage from "./pages/customer/CartPage";
import CheckoutPage from "./pages/customer/CheckoutPage";
import CustomerOrders from "./pages/customer/CustomerOrder";
import BecomeSeller from "./pages/customer/BecomeSeller";
import WishlistPage from "./pages/customer/WishlistPage";

import SellerDashboard from "./pages/seller/SellerDashboard";
import SellerOrders from "./pages/seller/SellerOrder";
import StockPrice from "./pages/seller/StockPrice";
import ProductWizard from "./pages/seller/ProductWizard";
import ProductCreate from "./pages/seller/ProductCreate";
import MyProducts from "./pages/seller/MyProduct";
import SellerDeliverySettings from "./pages/seller/SellerDelivery.jsx";

import AdminDashboard from "./pages/admin/AdminDashboard";
import SellerApprovals from "./pages/admin/SellerApprovals";
import AdminCategories from "./pages/admin/CategoryManagement";
import AdminAttributes from "./pages/admin/AdminAttributes";
import AdminProductTypes from "./pages/admin/AdminProductTypes";
import ProductReview from "./pages/admin/ProductReview";
import PendingProducts from "./pages/admin/PendingProducts";
import AdminUserShops from "./pages/admin/AdminUserShop";
import AdminShopProducts from "./pages/admin/AdminShopProducts";
import AdminDeliveries from "./pages/admin/AdminDelivery.jsx";
import AdminBrands from "./pages/admin/AdminBrand.jsx";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminPayments from "./pages/admin/AdminPayments";

import ForgotPassword from "./context/ForgotPassword.jsx";
import VerifyEmail from "./context/VerifyEmail.jsx";
import ChatPage from "./components/ChatPage.jsx";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            element={
              <ProtectedRoute disallowedRoles={["seller"]} allowGuests>
                <CustomerLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Catalog />} />
            <Route path="/products/:id" element={<ProductDetail />} />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/cart"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <CartPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/orders"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <CustomerOrders />
                </ProtectedRoute>
              }
            />

            <Route
              path="/chat"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <ChatPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/wishlist"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <WishlistPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/checkout"
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <CheckoutPage />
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

          <Route
            element={
              <ProtectedRoute allowedRoles={["seller"]}>
                <SellerLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/seller/dashboard" element={<SellerDashboard />} />
            <Route path="/seller/products" element={<MyProducts />} />
            <Route path="/seller/products/new" element={<ProductCreate />} />
            <Route path="/seller/products/:id" element={<ProductWizard />} />
            <Route path="/seller/products/:id/stock" element={<StockPrice />} />
            <Route path="/seller/orders" element={<SellerOrders />} />
            <Route path="/seller/chat" element={<ChatPage />} />
            <Route path="/seller/deliveries" element={<SellerDeliverySettings />} />
            <Route path="/seller/profile" element={<ProfilePage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/seller-requests" element={<SellerApprovals />} />
            <Route path="/admin/categories" element={<AdminCategories />} />
            <Route path="/admin/products" element={<PendingProducts />} />
            <Route path="/admin/review/:id" element={<ProductReview />} />
            <Route path="/admin/attributes" element={<AdminAttributes />} />
            <Route path="/admin/product-types" element={<AdminProductTypes />} />
            <Route path="/admin/shops" element={<AdminUserShops />} />
            <Route path="/admin/shops/:sellerId" element={<AdminShopProducts />} />
            <Route path="/admin/delivery" element={<AdminDeliveries />} />
            <Route path="/admin/brand" element={<AdminBrands />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/payments" element={<AdminPayments />} />
            <Route path="/admin/profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
