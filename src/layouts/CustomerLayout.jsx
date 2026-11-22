import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../context/auth";
import { getMyCart } from "../api/cart";
import api from "../api/axios";
import "../styles/layouts.css";

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const { data: cartRes } = useQuery({
    queryKey: ["cart"],
    queryFn: getMyCart,
    enabled: user?.role === "customer",
  });

  const { data: profileRes } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.get("/user/me").then((r) => r.data),
    enabled: Boolean(user),
  });

  const profile = profileRes?.data || user;
  const cartCount = cartRes?.data?.totalItems || 0;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <div className="customer-theme">
      <header className="customer-navbar">
        <Link to="/shop" className="customer-logo">
          MyStore
        </Link>

        <nav className="customer-links">
          <Link to="/shop">Shop</Link>

          {user?.role === "customer" && (
            <>
              <Link to="/cart">
                Cart {cartCount > 0 ? `(${cartCount})` : ""}
              </Link>
              <Link to="/orders">My Orders</Link>
              {user.sellerStatus === "none" && (
                <Link to="/become-seller" className="become-seller-pill">
                  Become a Seller
                </Link>
              )}
              {user.sellerStatus === "pending" && (
                <Link to="/become-seller" className="status-pill-pending">
                  Seller Pending
                </Link>
              )}
            </>
          )}

          {user?.role === "seller" && (
            <Link to="/seller/dashboard">Seller Studio</Link>
          )}
          {user?.role === "admin" && (
            <Link to="/admin/dashboard">Admin Panel</Link>
          )}

          {/* Profile Icon Dropdown */}
          <div className="profile-menu-wrap" ref={dropdownRef}>
            <button
              type="button"
              className="profile-icon-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Account Menu"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
              {user && (
                <span className="profile-btn-name">{profile?.username}</span>
              )}
            </button>

            {menuOpen && (
              <div className="profile-dropdown">
                {!user ? (
                  <>
                    <div className="pd-guest-header">Account</div>
                    <Link
                      to="/login"
                      className="pd-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      className="pd-item pd-item-primary"
                      onClick={() => setMenuOpen(false)}
                    >
                      Register
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="pd-user-info">
                      <div className="pd-name">{profile?.username}</div>
                      <div className="pd-detail">{profile?.email}</div>
                      <div className="pd-detail">
                        Phone: {profile?.phone || "Not set"}
                      </div>
                      <div className="pd-detail">
                        Addresses: {profile?.addresses?.length || 0} saved
                      </div>
                    </div>

                    <div className="pd-divider" />

                    <Link
                      to="/profile"
                      className="pd-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      Profile &amp; Addresses
                    </Link>

                    <button
                      type="button"
                      className="pd-item pd-logout"
                      onClick={handleLogout}
                    >
                      Logout
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </nav>
      </header>

      <main className="customer-content">
        <Outlet />
      </main>
    </div>
  );
}
