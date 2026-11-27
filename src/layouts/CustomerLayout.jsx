import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../context/auth";
import { getMyCart } from "../api/cart";
import { getPublicProductTypes } from "../api/product";
import api from "../api/axios";
import "../styles/layouts.css";

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [productType, setProductType] = useState(
    searchParams.get("productType") || ""
  );

  // Keep local controls in sync when URL changes (e.g. browser back)
  useEffect(() => {
    setSearch(searchParams.get("search") || "");
    setCategory(searchParams.get("category") || "");
    setProductType(searchParams.get("productType") || "");
  }, [searchParams]);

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

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: () =>
      api
        .get("/category/getAllCategory", {
          params: { isActive: "true", limit: 100 },
        })
        .then((r) => r.data.data || []),
  });

  const { data: typesRes } = useQuery({
    queryKey: ["public-product-types"],
    queryFn: getPublicProductTypes,
  });

  const productTypes = typesRes?.data || [];
  const visibleTypes = productTypes.filter(
    (t) => !category || t.category?._id === category
  );

  const profile = profileRes?.data || user;
  const cartCount = cartRes?.data?.totalItems || 0;

  useEffect(() => {
    const onPointerDown = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const goShop = (next) => {
    const params = new URLSearchParams();
    if (next.search?.trim()) params.set("search", next.search.trim());
    if (next.category) params.set("category", next.category);
    if (next.productType) params.set("productType", next.productType);

    const qs = params.toString();
    navigate({
      pathname: "/shop",
      search: qs ? `?${qs}` : "",
    });
  };

  const onSearchSubmit = (e) => {
    e.preventDefault();
    goShop({ search, category, productType });
  };

  const onCategoryChange = (value) => {
    setCategory(value);
    setProductType("");
    goShop({ search, category: value, productType: "" });
  };

  const onProductTypeChange = (value) => {
    setProductType(value);
    goShop({ search, category, productType: value });
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <div className="customer-theme">
      <header className="customer-navbar">
        <Link to="/" className="customer-logo">
          MyStore
        </Link>

        {/* Browse controls */}
        <div className="nav-browse">
          <select
            className="nav-select"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Category"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            className="nav-select"
            value={productType}
            onChange={(e) => onProductTypeChange(e.target.value)}
            aria-label="Product type"
          >
            <option value="">All types</option>
            {visibleTypes.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>

          <form className="nav-search" onSubmit={onSearchSubmit}>
            <input
              type="search"
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search products"
            />
            <button type="submit" className="nav-search-btn">
              Search
            </button>
          </form>
        </div>

        <nav className="customer-links" aria-label="Main">
          <NavLink
            to="/shop"
            className={({ isActive }) =>
              isActive ? "cust-link active" : "cust-link"
            }
          >
            Shop
          </NavLink>

          {user?.role === "customer" && (
            <>
              <NavLink
                to="/cart"
                className={({ isActive }) =>
                  isActive ? "cust-link active" : "cust-link"
                }
              >
                Cart
                {cartCount > 0 && (
                  <span className="cart-badge">{cartCount}</span>
                )}
              </NavLink>
              <NavLink
                to="/chat"
                className={({ isActive }) =>
                  isActive ? "cust-link active" : "cust-link"
                }
              >
                Messages
              </NavLink>
              {user.sellerStatus === "none" && (
                <Link to="/become-seller" className="become-seller-pill">
                  Become a Seller
                </Link>
              )}
              {user.sellerStatus === "pending" && (
                <Link to="/become-seller" className="status-pill-pending">
                  Seller pending
                </Link>
              )}
            </>
          )}

          {user?.role === "seller" && (
            <Link to="/seller/dashboard" className="cust-link">
              Seller Studio
            </Link>
          )}
          {user?.role === "admin" && (
            <Link to="/admin/dashboard" className="cust-link">
              Admin
            </Link>
          )}

          <div className="profile-menu-wrap" ref={dropdownRef}>
            <button
              type="button"
              className="profile-icon-btn"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
            >
              <span className="profile-btn-name">
                {user ? profile?.username || "Account" : "Account"}
              </span>
            </button>

            {menuOpen && (
              <div className="profile-dropdown" role="menu">
                {!user ? (
                  <>
                    <Link
                      to="/login"
                      className="pd-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      Log in
                    </Link>
                    <Link
                      to="/register"
                      className="pd-item pd-item-primary"
                      onClick={() => setMenuOpen(false)}
                    >
                      Create account
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="pd-user-header">
                      <strong>{profile?.username}</strong>
                      <span>{profile?.email}</span>
                    </div>
                    <div className="pd-divider" />
                    <Link
                      to="/profile"
                      className="pd-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      Profile &amp; addresses
                    </Link>
                    <button
                      type="button"
                      className="pd-item pd-logout"
                      onClick={handleLogout}
                    >
                      Log out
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
