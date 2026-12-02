import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Heart,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Search,
  ShoppingBag,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "../context/auth";
import { getMyCart } from "../api/cart";
import { getMyConversations } from "../api/chat";
import { getMyWishlist } from "../api/wishlist";
import { getPublicProductTypes } from "../api/product";
import NavDropdown from "../components/NavDropdown";
import api from "../api/axios";
import "../styles/layouts.css";
import "../styles/customerTheme.css";
export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);
  const [theme, setTheme] = useState("light");
  const dropdownRef = useRef(null);
  const [search, setSearch] = useState(
    searchParams.get("search") || ""
  );
  const [category, setCategory] = useState(
    searchParams.get("category") || ""
  );
  const [productType, setProductType] = useState(
    searchParams.get("productType") || ""
  );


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

  const { data: wishlistRes } = useQuery({
    queryKey: ["wishlist"],
    queryFn: getMyWishlist,
    enabled: user?.role === "customer",
  });

  const { data: conversationsRes } = useQuery({
    queryKey: ["chat-conversations"],
    queryFn: getMyConversations,
    enabled: user?.role === "customer",
    refetchInterval: 30000,
  });


  const { data: profileRes } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.get("/user/me").then((res) => res.data),
    enabled: Boolean(user),
  });


  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: () =>
      api
        .get("/category/getAllCategory", {
          params: {
            isActive: "true",
            limit: 100,
          },
        })
        .then((res) => res.data.data || []),
  });


  const { data: typesRes } = useQuery({
    queryKey: ["public-product-types"],
    queryFn: getPublicProductTypes,
  });

  const productTypes = typesRes?.data || [];

  const visibleTypes = productTypes.filter(
    (type) =>
      !category || type.category?._id === category
  );

  const profile = profileRes?.data || user;
  const cartCount = cartRes?.data?.totalItems || 0;
  const wishlistCount = wishlistRes?.data?.count || 0;
  const unreadMessageCount = (conversationsRes?.data || []).reduce(
    (total, conversation) => total + (conversation.customerUnread || 0),
    0
  );

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener(
        "mousedown",
        handlePointerDown
      );
    };
  }, []);

  const goShop = (next) => {
    setMobileMenuOpen(false);

    const params = new URLSearchParams();

    if (next.search?.trim()) {
      params.set("search", next.search.trim());
    }

    if (next.category) {
      params.set("category", next.category);
    }

    if (next.productType) {
      params.set("productType", next.productType);
    }

    const queryString = params.toString();

    navigate({
      pathname: "/shop",
      search: queryString ? `?${queryString}` : "",
    });
  };

  const onSearchSubmit = (event) => {
    event.preventDefault();

    goShop({
      search,
      category,
      productType,
    });
  };

  const onCategoryChange = (value) => {
    setCategory(value);
    setProductType("");

    goShop({
      search,
      category: value,
      productType: "",
    });
  };

  const onProductTypeChange = (value) => {
    setProductType(value);

    goShop({
      search,
      category,
      productType: value,
    });
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileMenuOpen(false);

    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div
      className={`customer-theme ${
        theme === "dark" ? "customer-theme--dark" : ""
      }${location.pathname === "/chat" ? " customer-theme--chat" : ""}`}
    >
      <header className="customer-navbar">
        <button
          type="button"
          className={`customer-menu-toggle ${
            mobileMenuOpen ? "is-open" : ""
          }`}
          aria-label={
            mobileMenuOpen
              ? "Close navigation menu"
              : "Open navigation menu"
          }
          aria-expanded={mobileMenuOpen}
          aria-controls="customer-navigation"
          onClick={() =>
            setMobileMenuOpen((isOpen) => !isOpen)
          }
        >
          {mobileMenuOpen ? (
            <X size={19} aria-hidden="true" />
          ) : (
            <Menu size={19} aria-hidden="true" />
          )}
        </button>

        <Link to="/" className="customer-logo">
          <span>Our Store</span>
        </Link>

        <NavLink
          to="/shop"
          className={({ isActive }) =>
            `customer-shop-quick-link${isActive ? " active" : ""}`
          }
        >
          Shop
        </NavLink>

        <form
          className="nav-search customer-search"
          onSubmit={onSearchSubmit}
        >
          <Search
            className="nav-search-icon"
            size={17}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search products, brands..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search products"
          />
        </form>

        <NavLink to="/cart" className="customer-cart-quick-link">
          <ShoppingBag
            className="customer-nav-icon"
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>Cart</span>
          <span className="cart-badge">{cartCount}</span>
        </NavLink>

        <button
          type="button"
          className={`customer-menu-backdrop ${
            mobileMenuOpen ? "is-open" : ""
          }`}
          aria-label="Close navigation menu"
          aria-hidden={!mobileMenuOpen}
          tabIndex={mobileMenuOpen ? 0 : -1}
          onClick={() => {
            setMobileMenuOpen(false);
            setMenuOpen(false);
          }}
        />

        <div
          id="customer-navigation"
          className={`customer-nav-content ${
            mobileMenuOpen ? "is-open" : ""
          }`}
          onClick={(event) => {
            if (event.target.closest("a")) {
              setMobileMenuOpen(false);
              setMenuOpen(false);
            }
          }}
        >
          <div className="customer-drawer-header">
            <span className="customer-drawer-brand">Our Store</span>
            <button
              type="button"
              className="customer-drawer-close"
              aria-label="Close navigation menu"
              onClick={() => {
                setMobileMenuOpen(false);
                setMenuOpen(false);
              }}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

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
              label="Product Type"
              value={productType}
              onChange={onProductTypeChange}
              options={[
                {
                  value: "",
                  label: "All product types",
                },
                ...visibleTypes.map((typeOption) => ({
                  value: typeOption._id,
                  label: typeOption.name,
                })),
              ]}
            />

            <NavDropdown
              label="Categories"
              value={category}
              onChange={onCategoryChange}
              options={[
                {
                  value: "",
                  label: "All categories",
                },
                ...categories.map((categoryOption) => ({
                  value: categoryOption._id,
                  label: categoryOption.name,
                })),
              ]}
            />
          </div>

          <nav
            className="customer-links"
            aria-label="Main"
          >
            <button
              type="button"
              className="customer-theme-toggle"
              onClick={() =>
                setTheme((current) =>
                  current === "dark" ? "light" : "dark"
                )
              }
              aria-label={`Switch to ${
                theme === "dark" ? "light" : "dark"
              } theme`}
              aria-pressed={theme === "dark"}
              title={`Switch to ${
                theme === "dark" ? "light" : "dark"
              } theme`}
            >
              {theme === "dark" ? (
                <Sun
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              ) : (
                <Moon
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              )}
              <span className="customer-theme-label">
                {theme === "dark" ? "Dark Mode" : "Light Mode"}
              </span>
            </button>

            {user?.role === "customer" && (
              <>
                <NavLink
                  to="/wishlist"
                  className={({ isActive }) =>
                    isActive ? "cust-link active" : "cust-link"
                  }
                >
                  <Heart
                    className="customer-nav-icon"
                    size={20}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  Wishlist
                  {wishlistCount > 0 && (
                    <span className="customer-wishlist-count">
                      {wishlistCount}
                    </span>
                  )}
                </NavLink>

                <NavLink
                  to="/orders"
                  className={({ isActive }) =>
                    isActive ? "cust-link active" : "cust-link"
                  }
                >
                  <Package
                    className="customer-nav-icon"
                    size={20}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  Orders
                </NavLink>

                <NavLink
                  to="/chat"
                  className={({ isActive }) =>
                    isActive ? "cust-link active" : "cust-link"
                  }
                >
                  <MessageSquare
                    className="customer-nav-icon"
                    size={20}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  Messages
                  {unreadMessageCount > 0 && (
                    <span
                      className="customer-message-count"
                      aria-label={`${unreadMessageCount} unread message${
                        unreadMessageCount === 1 ? "" : "s"
                      }`}
                    >
                      {unreadMessageCount}
                    </span>
                  )}
                </NavLink>

                {user.sellerStatus === "pending" && (
                  <Link
                    to="/become-seller"
                    className="status-pill-pending"
                  >
                    Seller pending
                  </Link>
                )}
              </>
            )}

            {user?.role === "seller" && (
              <Link
                to="/seller/dashboard"
                className="cust-link"
              >
                Seller Studio
              </Link>
            )}

            {user?.role === "admin" && (
              <Link
                to="/admin/dashboard"
                className="cust-link"
              >
                Admin
              </Link>
            )}

            <div
              className="profile-menu-wrap"
              ref={dropdownRef}
            >
              {user ? (
                <button
                  type="button"
                  className="profile-icon-btn"
                  aria-label="Account options"
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  <span className="customer-profile-avatar">
                    <UserRound
                      size={17}
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="profile-btn-name">
                    {profile?.username || "Account"}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="profile-icon-btn"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                >
                  <span className="customer-profile-avatar">
                    <UserRound
                      size={17}
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="profile-btn-name">Account</span>
                </button>
              )}

              {menuOpen && (
                <div
                  className="profile-dropdown"
                  role="menu"
                >
                  {!user ? (
                    <>
                      <Link
                        to="/login"
                        role="menuitem"
                        className="profile-dropdown-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        Log in
                      </Link>

                      <Link
                        to="/register"
                        role="menuitem"
                        className="profile-dropdown-item profile-dropdown-item-primary"
                        onClick={() => setMenuOpen(false)}
                      >
                        Create account
                      </Link>
                    </>
                  ) : (
                    <>
                      <div className="profile-dropdown-info">
                        <strong>
                          {profile?.username || "Account"}
                        </strong>

                        <span>
                          {profile?.email || ""}
                        </span>
                      </div>

                      <Link
                        to="/profile"
                        role="menuitem"
                        className="profile-dropdown-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        Profile &amp; addresses
                      </Link>

                      {user.role === "customer" &&
                        ["none", "rejected"].includes(
                          user.sellerStatus
                        ) && (
                          <Link
                            to="/become-seller"
                            role="menuitem"
                            className="profile-dropdown-item profile-dropdown-item-primary"
                            onClick={() => setMenuOpen(false)}
                          >
                            Become a Seller
                          </Link>
                        )}

                      <button
                        type="button"
                        role="menuitem"
                        className="profile-dropdown-item profile-dropdown-item-danger"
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
          <div className="customer-drawer-footer">
            Our Store · Gen 2 UI
          </div>
        </div>
      </header>

      <Outlet context={{ theme, setTheme }} />
    </div>
  );
}
