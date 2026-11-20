import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/admin/AdminDashboard";

import SellerDashboard from "./pages/seller/SellerDashboard";

import ManageUsers from "./pages/admin/ManageUsers";
import SellerApplicationDetails from "./pages/admin/SellerApplicationDetails";
import { ApplyToSeller } from "./pages/customer/ApplyToSeller";
import CategoryManagement from "./pages/admin/mangeCategory";
import ManageAttributes from "./pages/admin/ManageAttributes";
import ManageProductTypes from "./pages/admin/ManageProductTypes";
import PendingProducts from "./pages/admin/PendingProducts";
import MyProducts from "./pages/seller/MyProducts";
import CreateProductWizard from "./pages/seller/CreateProduct";
import ProductDetail from "./pages/customer/ProductDetail";
import Shop from "./pages/customer/Shop";
import Cart from "./pages/customer/Cart";


function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />


          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute roles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/user"
            element={
              <ProtectedRoute roles={["admin"]}>
                <ManageUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/category"
            element={
              <ProtectedRoute roles={["admin"]}>
                <CategoryManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/attributes"
            element={
              <ProtectedRoute roles={["admin"]}>
                <ManageAttributes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/product-types"
            element={
              <ProtectedRoute roles={["admin"]}>
                <ManageProductTypes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products/pending"
            element={
              <ProtectedRoute roles={["admin"]}>
                <PendingProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/applications/:id"
            element={
              <ProtectedRoute roles={["admin"]}>
                <SellerApplicationDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/seller/dashboard"
            element={
              <ProtectedRoute roles={["seller"]}>
                <SellerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/products"
            element={
              <ProtectedRoute roles={["seller"]}>
                <MyProducts />
              </ProtectedRoute>
            }
          />


          <Route
            path="/seller/products/create"
            element={
              <ProtectedRoute roles={["seller"]}>
                <CreateProductWizard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/seller/products/:productId/create"
            element={
              <ProtectedRoute roles={["seller"]}>
                <CreateProductWizard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/applytoseller"
            element={
              <ProtectedRoute roles={["customer"]}>
                <ApplyToSeller />
              </ProtectedRoute>
            }
          />

           <Route
            path="/cart"
            element={
              <ProtectedRoute roles={["customer"]}>
                <Cart />
              </ProtectedRoute>
            }
          />
          

          <Route path="/products" element={<Shop />} />
          <Route path="/products/:productId" element={<ProductDetail />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;