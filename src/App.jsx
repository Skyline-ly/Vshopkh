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


function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />

        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Profile - any logged in user */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Admin only */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute roles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Seller only */}
          <Route
            path="/seller/dashboard"
            element={
              <ProtectedRoute roles={["seller"]}>
                <SellerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/applytoseller"
            element={
              <ProtectedRoute roles={["customer"]}>
                <ApplyToSeller/>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/user"
            element={
              <ProtectedRoute roles={["admin"]}>
                <ManageUsers/>
              </ProtectedRoute>
            }
          />
          <Route
  path="/admin/category"
  element={
    <ProtectedRoute roles={["admin"]}>
      <CategoryManagement/>
    </ProtectedRoute>
  }
/>
          <Route
            path="/admin/applications/:id"
            element={
              <ProtectedRoute roles={["admin"]}>
                <SellerApplicationDetails/>
              </ProtectedRoute>
            }
          />
        </Routes>


      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;