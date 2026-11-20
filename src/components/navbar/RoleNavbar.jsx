import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { getMyCart, getPendingProducts } from "../../api/apiendpoint";
import { useAuth } from "../../context/AuthContext";
import Logout from "../auth/Logout";

const roleStyles = {
  guest: "text-slate-600",
  customer: "text-blue-600",
  seller: "text-amber-600",
  admin: "text-red-600",
};

const publicLinks = [
  { label: "Home", to: "/" },
  { label: "Categories", to: "/products" },
  { label: "About", to: "/#about" },
];

const linksForRole = {
  guest: publicLinks,
  customer: publicLinks,
  seller: [
    { label: "Dashboard", to: "/seller/dashboard" },
    { label: "My Products", to: "/seller/products" },
    { label: "Product Types", to: "/admin/product-types" },
  ],
  admin: [
    { label: "Dashboard", to: "/admin/dashboard" },
    {
      label: "Products",
      children: [
        { label: "Pending", to: "/admin/products/pending" },
        { label: "All Products", to: "/products" },
      ],
    },
    {
      label: "Catalog",
      children: [
        { label: "Categories", to: "/admin/category" },
        { label: "Product Types", to: "/admin/product-types" },
        { label: "Attributes", to: "/admin/attributes" },
      ],
    },
    { label: "Users", to: "/admin/user" },
  ],
};

const accountLinks = {
  customer: [
    { label: "My Profile", to: "/profile" },
    { label: "My Cart", to: "/cart" },
    { label: "Become a Seller", to: "/applytoseller" },
  ],
  seller: [
    { label: "My Profile", to: "/profile" },
    { label: "Dashboard", to: "/seller/dashboard" },
    { label: "My Products", to: "/seller/products" },
    { label: "Add Product", to: "/seller/products/create" },
    { label: "Product Types", to: "/admin/product-types" },
  ],
  admin: [
    { label: "My Profile", to: "/profile" },
    { label: "Pending Products", to: "/admin/products/pending" },
    { label: "Categories", to: "/admin/category" },
    { label: "Product Types", to: "/admin/product-types" },
    { label: "Attributes", to: "/admin/attributes" },
    { label: "Users", to: "/admin/user" },
    { label: "Seller Apps", to: "/admin/user" },
  ],
};

const linkClass = ({ isActive }, activeColor) =>
  `rounded-md px-3 py-2 text-sm transition-all duration-150 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
    isActive ? `font-bold ${activeColor}` : "font-medium text-gray-700"
  }`;

function RoleNavLink({ item, activeColor, onNavigate }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        wrapperRef.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  if (!item.children) {
    return (
      <NavLink
        to={item.to}
        end={item.to === "/"}
        className={(state) => linkClass(state, activeColor)}
        onClick={onNavigate}
      >
        {item.label}
      </NavLink>
    );
  }

  const focusMenuItem = (index) => {
    const items = menuRef.current?.querySelectorAll("a");
    if (items?.length) items[index]?.focus();
  };
  const handleMenuKeyDown = (event) => {
    const items = [...(menuRef.current?.querySelectorAll("a") || [])];
    const currentIndex = items.indexOf(document.activeElement);
    if (!open && event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => focusMenuItem(0));
    } else if (event.key === "Escape") {
      setOpen(false);
      wrapperRef.current?.querySelector("button")?.focus();
    } else if (items.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      focusMenuItem((currentIndex + direction + items.length) % items.length);
    } else if (items.length && event.key === "Home") {
      event.preventDefault();
      focusMenuItem(0);
    } else if (items.length && event.key === "End") {
      event.preventDefault();
      focusMenuItem(items.length - 1);
    }
  };

  return (
    <div className="relative" ref={wrapperRef} onKeyDown={handleMenuKeyDown}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition-all duration-150 hover:bg-gray-100 ${activeColor}`}
      >
        {item.label}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          className="absolute left-0 top-full z-50 mt-2 min-w-50 rounded-lg border border-gray-200 bg-white p-2 shadow-lg"
        >
          {item.children.map((child) => (
            <NavLink
              key={child.to}
              to={child.to}
              role="menuitem"
              className={(state) =>
                `block rounded-md px-3 py-2 text-sm transition-all duration-150 hover:bg-gray-100 ${
                  state.isActive ? `font-bold ${activeColor}` : "text-gray-700"
                }`
              }
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
            >
              {child.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

function MobileDrawer({ role, navItems, accountItems, onClose, onLogout, activeColor }) {
  const [openGroups, setOpenGroups] = useState({});

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="fixed inset-0 top-16 z-40 bg-black/30 md:hidden" onClick={onClose}>
      <aside
        aria-label="Mobile navigation"
        className="h-full w-full max-w-sm overflow-y-auto bg-white p-4 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <nav className="flex flex-col" aria-label="Main navigation">
          {navItems.map((item) =>
            item.children ? (
              <div key={item.label}>
                <button
                  type="button"
                  aria-expanded={Boolean(openGroups[item.label])}
                  onClick={() =>
                    setOpenGroups((current) => ({
                      ...current,
                      [item.label]: !current[item.label],
                    }))
                  }
                  className="flex w-full items-center justify-between rounded-md px-3 py-3 text-left text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  {item.label}
                  <ChevronDown
                    size={16}
                    className={
                      openGroups[item.label]
                        ? "rotate-180 transition-transform"
                        : "transition-transform"
                    }
                    aria-hidden="true"
                  />
                </button>
                {openGroups[item.label] && (
                  <div className="ml-3 border-l border-gray-200 pl-2">
                    {item.children.map((child) => (
                      <NavLink
                        key={child.to}
                        to={child.to}
                        onClick={onClose}
                        className={(state) =>
                          `block rounded-md px-3 py-2 text-sm ${
                            state.isActive
                              ? `font-bold ${activeColor}`
                              : "text-gray-700"
                          }`
                        }
                      >
                        {child.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={onClose}
                className={(state) =>
                  `rounded-md px-3 py-3 text-sm ${
                    state.isActive
                      ? `font-bold ${activeColor}`
                      : "font-medium text-gray-700"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ),
          )}
        </nav>
        <div className="my-3 border-t" />
        {role === "guest" ? (
          <div className="flex flex-col gap-2">
            <Link
              to="/login"
              onClick={onClose}
              className="rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              Login
            </Link>
            <Link
              to="/register"
              onClick={onClose}
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Register
            </Link>
          </div>
        ) : (
          <div className="flex flex-col">
            {accountItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                className="rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                {item.label}
              </Link>
            ))}
            <Logout
              onLoggedOut={onLogout}
              className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
            />
          </div>
        )}
      </aside>
    </div>
  );
}

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function RoleNavbar({ roleOverride }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [desktopSearchOpen, setDesktopSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const avatarRef = useRef(null);
  const avatarMenuRef = useRef(null);
  const searchRef = useRef(null);

  const role = roleOverride || (isAuthenticated && user?.role ? user.role : "guest");
  const activeColor = roleStyles[role] ?? roleStyles.guest;
  const navItems = linksForRole[role] ?? publicLinks;
  const accountItems = accountLinks[role] ?? [];
  const displayName = user?.name || user?.username || "Account";
  const notificationCount =
    role === "admin"
      ? pendingCount
      : Number(user?.notificationCount ?? user?.unreadNotifications ?? 0);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    if (!avatarOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!avatarRef.current?.contains(event.target)) setAvatarOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setAvatarOpen(false);
        avatarRef.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [avatarOpen]);

  useEffect(() => {
    let active = true;
    if (role === "customer") {
      getMyCart()
        .then((response) => {
          if (active) setCartCount(response.data.data?.totalItems || 0);
        })
        .catch((error) => console.error("Unable to load cart count:", error));
    } else {
      setCartCount(0);
    }
    if (role === "admin") {
      getPendingProducts()
        .then((response) => {
          if (active) setPendingCount(response.data.data?.length || 0);
        })
        .catch((error) => console.error("Unable to load pending product count:", error));
    } else {
      setPendingCount(0);
    }
    return () => {
      active = false;
    };
  }, [role]);

  useEffect(() => {
    if (desktopSearchOpen || mobileSearchOpen) searchRef.current?.focus();
  }, [desktopSearchOpen, mobileSearchOpen]);

  const submitSearch = (event) => {
    event.preventDefault();
    const query = searchText.trim();
    if (query) navigate(`/products?search=${encodeURIComponent(query)}`);
    setDesktopSearchOpen(false);
    setMobileSearchOpen(false);
    setSearchText("");
  };

  const handleAvatarMenuKeyDown = (event) => {
    const items = [...(avatarMenuRef.current?.querySelectorAll('[role="menuitem"]') || [])];
    const currentIndex = items.indexOf(document.activeElement);
    if (!avatarOpen && event.key === "ArrowDown") {
      event.preventDefault();
      setAvatarOpen(true);
      requestAnimationFrame(() => avatarMenuRef.current?.querySelector('[role="menuitem"]')?.focus());
    } else if (event.key === "Escape") {
      setAvatarOpen(false);
      avatarRef.current?.querySelector("button")?.focus();
    } else if (items.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      items[(currentIndex + direction + items.length) % items.length]?.focus();
    } else if (items.length && event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (items.length && event.key === "End") {
      event.preventDefault();
      items.at(-1)?.focus();
    }
  };

  const notificationOrCart =
    role === "customer" ? (
      <Link
        to="/cart"
        aria-label={`Cart${cartCount ? `, ${cartCount} items` : ""}`}
        className="relative rounded-full p-2 text-gray-600 hover:bg-gray-100"
      >
        <ShoppingCart size={20} aria-hidden="true" />
        <CountBadge count={cartCount} />
      </Link>
    ) : role === "seller" || role === "admin" ? (
      <button
        type="button"
        aria-label={`Notifications${
          notificationCount
            ? `, ${notificationCount} ${role === "admin" ? "pending approvals" : "unread"}`
            : ""
        }`}
        className="relative rounded-full p-2 text-gray-600 hover:bg-gray-100"
      >
        <Bell size={20} aria-hidden="true" />
        <CountBadge count={notificationCount} />
      </button>
    ) : null;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-full max-w-screen-2xl items-center gap-2 px-3 sm:px-5 lg:px-8">
          <Link
            to="/"
            aria-label="ShopName home"
            className="flex shrink-0 items-center gap-2 text-lg font-bold text-gray-900"
          >
            <span aria-hidden="true">🛍️</span>
            <span>ShopName</span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="mx-auto hidden items-center gap-1 md:flex"
          >
            {navItems.map((item) => (
              <RoleNavLink
                key={item.to || item.label}
                item={item}
                activeColor={activeColor}
              />
            ))}
          </nav>

          {desktopSearchOpen && (
            <form onSubmit={submitSearch} role="search" className="hidden items-center md:flex">
              <input
                ref={searchRef}
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-44 rounded-l-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 lg:w-56"
              />
              <button
                type="submit"
                className="rounded-r-md border border-l-0 border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Search
              </button>
            </form>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label={desktopSearchOpen ? "Close search" : "Open search"}
              onClick={() => setDesktopSearchOpen((current) => !current)}
              className="hidden rounded-full p-2 text-gray-600 transition-all duration-150 hover:bg-gray-100 md:inline-flex"
            >
              {desktopSearchOpen ? <X size={20} aria-hidden="true" /> : <Search size={20} aria-hidden="true" />}
            </button>
            <button
              type="button"
              aria-label="Open search"
              onClick={() => setMobileSearchOpen(true)}
              className="rounded-full p-2 text-gray-600 hover:bg-gray-100 md:hidden"
            >
              <Search size={20} aria-hidden="true" />
            </button>
            <div className="hidden md:block">{notificationOrCart}</div>
            <div className="md:hidden">{notificationOrCart}</div>
            {role === "guest" ? (
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  to="/login"
                  className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-blue-700"
                >
                  Register
                </Link>
              </div>
            ) : (
              <>
                <div
                  ref={avatarRef}
                  onKeyDown={handleAvatarMenuKeyDown}
                  className="relative hidden items-center gap-2 md:flex"
                >
                  <button
                    type="button"
                    aria-label={`Open ${displayName}'s account menu`}
                    aria-haspopup="menu"
                    aria-expanded={avatarOpen}
                    onClick={() => setAvatarOpen((current) => !current)}
                    className="flex items-center gap-2 rounded-full p-1 transition-all duration-150 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600">
                      <User size={18} aria-hidden="true" />
                    </span>
                    <span className="max-w-28 truncate text-sm font-medium text-gray-700">{displayName}</span>
                    <ChevronDown size={16} className={activeColor} aria-hidden="true" />
                  </button>
                  {avatarOpen && (
                    <div
                      ref={avatarMenuRef}
                      role="menu"
                      className="absolute right-0 top-full z-50 mt-2 min-w-50 rounded-lg border border-gray-200 bg-white p-2 shadow-lg"
                    >
                      {accountItems.map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          role="menuitem"
                          onClick={() => setAvatarOpen(false)}
                          className="block rounded-md px-3 py-2 text-sm text-gray-700 transition-all duration-150 hover:bg-gray-100"
                        >
                          {item.label}
                        </Link>
                      ))}
                      <div className="my-1 border-t" />
                      <Logout
                        role="menuitem"
                        onLoggedOut={() => {
                          setAvatarOpen(false);
                          setDrawerOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 transition-all duration-150 hover:bg-red-50"
                      />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={`Open ${displayName}'s account`}
                  onClick={() => setDrawerOpen(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 md:hidden"
                >
                  <User size={18} aria-hidden="true" />
                </button>
              </>
            )}
            <button
              type="button"
              aria-label={drawerOpen ? "Close menu" : "Open menu"}
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((current) => !current)}
              className="rounded-md p-2 text-gray-700 hover:bg-gray-100 md:hidden"
            >
              {drawerOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="fixed inset-x-0 top-0 z-60 flex h-16 items-center gap-2 border-b bg-white px-3 shadow-sm md:hidden">
            <form onSubmit={submitSearch} role="search" className="flex min-w-0 flex-1 gap-2">
              <input
                ref={searchRef}
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
              <button type="submit" aria-label="Submit search" className="rounded-md bg-gray-100 p-2 text-gray-700">
                <Search size={20} aria-hidden="true" />
              </button>
            </form>
            <button
              type="button"
              aria-label="Close search"
              onClick={() => setMobileSearchOpen(false)}
              className="rounded-md p-2 text-gray-700 hover:bg-gray-100"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </header>
      <div aria-hidden="true" className="h-16" />
      {drawerOpen && (
        <MobileDrawer
          role={role}
          navItems={navItems}
          accountItems={accountItems}
          onClose={closeDrawer}
          onLogout={() => {
            setAvatarOpen(false);
            setDrawerOpen(false);
          }}
          activeColor={activeColor}
        />
      )}
    </>
  );
}

export default RoleNavbar;
