import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Moon, Search, Sun, UserRound } from "lucide-react";
import { useAuth } from "../context/auth";
import { getMyCart } from "../api/cart";
import { getPublicProductTypes } from "../api/product";
import NavDropdown from "../components/NavDropdown";
import api from "../api/axios";
import "../styles/layouts.css";
import "../styles/customerTheme.css";

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("customer-theme") || "light"
  );
  const dropdownRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("customer-theme", theme);
  }, [theme]);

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
    setMobileMenuOpen(false);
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
    setMobileMenuOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <div
      className={`customer-theme ${
        theme === "dark" ? "customer-theme--dark" : ""
      }`}
    >
      <header className="customer-navbar">
        <Link to="/" className="customer-logo">
          <span>Our Store</span>
        </Link>

        <button
          type="button"
          className={`customer-menu-toggle ${
            mobileMenuOpen ? "is-open" : ""
          }`}
          aria-label={
            mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={mobileMenuOpen}
          aria-controls="customer-navigation"
          onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
        >
          <span className="customer-menu-icon" aria-hidden="true" />
        </button>

        <div
          id="customer-navigation"
          className={`customer-nav-content ${
            mobileMenuOpen ? "is-open" : ""
          }`}
          onClick={(event) => {
            if (event.target.closest("a")) {
              setMobileMenuOpen(false);
            }
          }}
        >
          <div className="nav-browse">
            <NavLink
              to="/shop"
              className={({ isActive }) =>
                isActive ? "cust-link active" : "cust-link"
              }
            >
              Shop
            </NavLink>

            <NavDropdown
              label="Category"
              value={category}
              onChange={onCategoryChange}
              options={[
                { value: "", label: "Category" },
                ...categories.map((categoryOption) => ({
                  value: categoryOption._id,
                  label: categoryOption.name,
                })),
              ]}
            />

            <NavDropdown
              label="Product type"
              variant="pill"
              value={productType}
              onChange={onProductTypeChange}
              options={[
                { value: "", label: "Product Type" },
                ...visibleTypes.map((typeOption) => ({
                  value: typeOption._id,
                  label: typeOption.name,
                })),
              ]}
            />

            <form className="nav-search" onSubmit={onSearchSubmit}>
              <Search
                className="nav-search-icon"
                size={17}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                type="search"
                placeholder="Search products..."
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
            <button
              type="button"
              className="customer-theme-toggle"
              onClick={() =>
                setTheme((current) => (current === "dark" ? "light" : "dark"))
              }
              aria-label={`Switch to ${
                theme === "dark" ? "light" : "dark"
              } theme`}
              aria-pressed={theme === "dark"}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              {theme === "dark" ? (
                <Sun size={16} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Moon size={16} strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </button>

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
                <UserRound
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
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
        </div>
      </header>

      <main className="customer-content">
        <Outlet />
      </main>
    </div>
  );
}
