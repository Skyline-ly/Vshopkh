import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Heart, LoaderCircle, X } from "lucide-react";
import { getPublicProduct } from "../../api/product";
import { getPublicSellerProfile } from "../../api/user";
import { getMyWishlist, toggleWishlist } from "../../api/wishlist";
import { useAuth } from "../../context/auth";
import api from "../../api/axios";
import "../../styles/product.css";

export default function ProductDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { user } = useAuth();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["public-product", id],
    queryFn: () => getPublicProduct(id),
  });

  const product = data?.data;
  const sellerId = product?.seller?._id;
  const [sellerInfoOpen, setSellerInfoOpen] = useState(false);
  const {
    data: sellerInfoResponse,
    isLoading: isSellerInfoLoading,
    isError: isSellerInfoError,
    error: sellerInfoError,
  } = useQuery({
    queryKey: ["public-seller", sellerId],
    queryFn: () => getPublicSellerProfile(sellerId),
    enabled: Boolean(sellerId),
  });
  const sellerInfo = sellerInfoResponse?.data;

  useEffect(() => {
    if (!sellerInfoOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSellerInfoOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sellerInfoOpen]);

  const [selected, setSelected] = useState({});
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [isErr, setIsErr] = useState(false);
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isCartAdded, setIsCartAdded] = useState(false);

  useEffect(() => {
    if (!isCartAdded) return undefined;
    const timer = setTimeout(() => setIsCartAdded(false), 1600);
    return () => clearTimeout(timer);
  }, [isCartAdded]);

  const { data: wishlistRes } = useQuery({
    queryKey: ["wishlist"],
    queryFn: getMyWishlist,
    enabled: user?.role === "customer",
  });

  const wishlisted = (wishlistRes?.data?.items || []).some(
    (item) => item._id === id
  );

  const handleWishlist = async () => {
    if (!user) return;
    try {
      await toggleWishlist(id);
      qc.invalidateQueries({ queryKey: ["wishlist"] });
      setIsErr(false);
      setMsg("");
    } catch (error) {
      setIsErr(true);
      setMsg(error.response?.data?.message || "Could not update wishlist");
    }
  };

  const options = product?.options || [];

  const variant = useMemo(() => {
    const activeVariants = (product?.variants || []).filter(
      (item) => item.isActive !== false
    );
    if (!activeVariants.length) return null;
    if (!options.length) return activeVariants[0];

    const allSelected = options.every((option) => {
      const attributeId = String(option.attribute?._id || option.attribute);
      return Boolean(selected[attributeId]);
    });
    if (!allSelected) return null;

    return (
      activeVariants.find((item) =>
        (item.combination || []).every((choice) => {
          const attributeId = String(
            choice.attribute?._id || choice.attribute
          );
          return selected[attributeId] === choice.value;
        })
      ) || null
    );
  }, [product, selected, options]);

  const displayImage = useMemo(() => {
    if (variant?.image?.url) return variant.image.url;

    for (const opt of options) {
      const attrId = String(opt.attribute?._id || opt.attribute);
      const valObj = (opt.values || []).find(
        (v) => v.value === selected[attrId]
      );
      if (valObj?.image?.url) return valObj.image.url;
    }

    for (const opt of options) {
      const firstImg = (opt.values || []).find((v) => v.image?.url);
      if (firstImg) return firstImg.image.url;
    }

    const firstVariantImg = (product?.variants || []).find(
      (v) => v.isActive !== false && v.image?.url
    );
    return firstVariantImg?.image?.url || null;
  }, [product, variant, selected, options]);

  const thumbs = useMemo(() => {
    const urls = new Set();
    if (displayImage) urls.add(displayImage);
    for (const opt of options) {
      for (const v of opt.values || []) {
        if (v.image?.url) urls.add(v.image.url);
      }
    }
    for (const v of product?.variants || []) {
      if (v.isActive !== false && v.image?.url) urls.add(v.image.url);
    }
    return [...urls].slice(0, 6);
  }, [displayImage, options, product]);

  const [mainImage, setMainImage] = useState(null);
  const activeImage = mainImage || displayImage;

  const specRows = useMemo(() => {
    if (!product) return [];
    const rows = [];
    const brandLabel = product.brandName || product.brand?.name;
    if (brandLabel) rows.push({ label: "Brand", value: brandLabel });
    if (Array.isArray(product.specifications)) {
      for (const s of product.specifications) {
        if (s?.label && s?.value) {
          rows.push({ label: s.label, value: s.value });
        }
      }
    }
    return rows;
  }, [product]);

  const visibleSpecs = showAllSpecs ? specRows : specRows.slice(0, 6);

  const stockLabel = (() => {
    if (!options.length) {
      const v = (product?.variants || []).find((x) => x.isActive !== false);
      if (!v) return "Unavailable";
      if (v.stock <= 0) return "Out of stock";
      if (v.stock <= 5) return `Only ${v.stock} left`;
      return "In stock";
    }
    if (!variant) return "Select all options";
    if (variant.stock <= 0) return "Out of stock";
    if (variant.stock <= 5) return `Only ${variant.stock} left`;
    return "In stock";
  })();

  const stockTone =
    stockLabel === "Out of stock" || stockLabel === "Unavailable"
      ? "danger"
      : stockLabel.startsWith("Only")
      ? "warn"
      : stockLabel === "Select all options"
      ? "muted"
      : "ok";

  const selectValue = (attrId, value) => {
    setSelected((current) => {
      if (current[attrId] !== value) {
        return { ...current, [attrId]: value };
      }

      const next = { ...current };
      delete next[attrId];
      return next;
    });
    setQty(1);
    setMsg("");
    setMainImage(null);
  };

  const isOptionValueAvailable = (attrId, value) =>
    (product?.variants || []).some((candidate) => {
      if (candidate.isActive === false || candidate.stock <= 0) return false;

      const combination = candidate.combination || [];
      const includesValue = combination.some(
        (choice) =>
          String(choice.attribute?._id || choice.attribute) === attrId &&
          choice.value === value
      );
      if (!includesValue) return false;

      return Object.entries(selected).every(([selectedAttrId, selectedValue]) => {
        if (selectedAttrId === attrId) return true;

        return combination.some(
          (choice) =>
            String(choice.attribute?._id || choice.attribute) === selectedAttrId &&
            choice.value === selectedValue
        );
      });
    });

  const addToCart = async () => {
    if (isAddingToCart) return;
    if (!variant) {
      setIsErr(true);
      setMsg("Select all options first");
      return;
    }
    if (variant.stock < qty) {
      setIsErr(true);
      setMsg("Not enough stock for this quantity");
      return;
    }
    setIsAddingToCart(true);
    setIsCartAdded(false);
    try {
      await api.post("/cart/add", {
        productId: product._id,
        variantId: variant._id,
        quantity: qty,
      });
      setIsErr(false);
      setMsg("");
      setIsCartAdded(true);
      qc.invalidateQueries({ queryKey: ["cart"] });
    } catch (e) {
      setIsErr(true);
      const errorMessage = e.response?.data?.message;
      setMsg(
        errorMessage === "API route not found"
          ? "Account required"
          : errorMessage || "Failed to add to cart"
      );
    } finally {
      setIsAddingToCart(false);
    }
  };

  if (isLoading) return <div className="prod-page">Loading product…</div>;

  if (isError || !product) {
    return (
      <div className="prod-page">
        <p className="alert-error" role="alert">
          {error?.response?.data?.message || "Product could not be found."}
        </p>
        <Link className="btn" to="/shop">
          Back to shop
        </Link>
      </div>
    );
  }

  const canAdd = Boolean(variant && variant.stock >= qty);

  return (
    <div className="prod-page pd-page">
      <div className="pd-topbar">
        <Link className="btn" to="/shop">
          ← Back to Shop
        </Link>
      </div>

      <div className="pd-layout">
        <div className="pd-gallery">
          <div className="pd-main-image">
            {activeImage ? (
              <img src={activeImage} alt={product.name} />
            ) : (
              <div className="pd-image-placeholder">No image</div>
            )}
          </div>

          {thumbs.length > 1 && (
            <div className="pd-thumbs">
              {thumbs.map((url) => (
                <button
                  key={url}
                  type="button"
                  className={`pd-thumb ${activeImage === url ? "active" : ""}`}
                  onClick={() => setMainImage(url)}
                >
                  <img src={url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pd-buybox">
          <div className="pd-title-row">
            <h1 className="pd-title">{product.name}</h1>
            {user?.role === "customer" && (
              <button
                type="button"
                className={`pd-wishlist ${wishlisted ? "is-active" : ""}`}
                onClick={handleWishlist}
                aria-label={
                  wishlisted
                    ? `Remove ${product.name} from wishlist`
                    : `Add ${product.name} to wishlist`
                }
              >
                <Heart
                  size={20}
                  fill={wishlisted ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          {product.seller?.username && (
            <p className="pd-seller">
              <button
                type="button"
                className="pd-seller-trigger"
                onClick={() => setSellerInfoOpen(true)}
                aria-haspopup="dialog"
              >
                {sellerInfo?.shopName || product.seller.username}
              </button>
            </p>
          )}

          <div className="pd-price-row">
            <span className="pd-price">
              {variant
                ? `$${Number(variant.price).toFixed(2)}`
                : product.minPrice != null
                ? `From $${Number(product.minPrice).toFixed(2)}`
                : "—"}
            </span>
            {variant?.compareAtPrice > variant?.price && (
              <span className="pd-compare">
                ${Number(variant.compareAtPrice).toFixed(2)}
              </span>
            )}
          </div>

          <p className={`pd-stock pd-stock-${stockTone}`}>{stockLabel}</p>

          {options.map((opt) => {
            const attrId = String(opt.attribute?._id || opt.attribute);
            const attrName = opt.attribute?.name || "Option";
            const chosen = selected[attrId];
            const hasImages = (opt.values || []).some((v) => v.image?.url);

            return (
              <div key={attrId} className="pd-option">
                <div className="pd-option-label">
                  {attrName}
                  {chosen ? (
                    <span className="pd-option-value">: {chosen}</span>
                  ) : null}
                </div>

                <div className={`pd-option-values ${hasImages ? "swatches" : "pills"}`}>
                  {(opt.values || []).map((val) => {
                    const active = chosen === val.value;
                    const disabled =
                      !active && !isOptionValueAvailable(attrId, val.value);
                    if (hasImages && val.image?.url) {
                      return (
                        <button
                          key={val._id || val.value}
                          type="button"
                          title={val.value}
                          aria-pressed={active}
                          disabled={disabled}
                          className={`pd-swatch ${active ? "active" : ""}`}
                          onClick={() => selectValue(attrId, val.value)}
                        >
                          <img src={val.image.url} alt={val.value} />
                          <span>{val.value}</span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={val._id || val.value}
                        type="button"
                        aria-pressed={active}
                        disabled={disabled}
                        className={`pd-pill ${active ? "active" : ""}`}
                        onClick={() => selectValue(attrId, val.value)}
                      >
                        {val.value}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="pd-cta-row">
            <div className="pd-qty">
              <button
                type="button"
                className="pd-qty-btn"
                disabled={qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <input
                type="number"
                min={1}
                max={variant?.stock || 99}
                value={qty}
                onChange={(e) => {
                  const n = Math.max(1, Number(e.target.value) || 1);
                  setQty(n);
                }}
              />
              <button
                type="button"
                className="pd-qty-btn"
                disabled={variant ? qty >= variant.stock : false}
                onClick={() =>
                  setQty((q) =>
                    variant ? Math.min(variant.stock, q + 1) : q + 1
                  )
                }
              >
                +
              </button>
            </div>

            <button
              type="button"
              className={`btn btn-primary pd-add${
                isCartAdded ? " is-added" : ""
              }`}
              disabled={!canAdd || isAddingToCart}
              onClick={addToCart}
            >
              {isAddingToCart ? (
                <>
                  <LoaderCircle
                    className="pd-add__spinner"
                    size={18}
                    aria-hidden="true"
                  />
                  Adding…
                </>
              ) : isCartAdded ? (
                <>
                  <Check size={18} aria-hidden="true" />
                  Added to cart
                </>
              ) : (
                "Add to cart"
              )}
            </button>
          </div>

          {msg && isErr && (
            <p className="msg-danger" role="alert">
              {msg}
            </p>
          )}

          {product.description && (
            <div className="pd-desc">
              <h3>About this item</h3>
              <p>{product.description}</p>
            </div>
          )}

          {specRows.length > 0 && (
            <div className="pd-specs">
              <h3>Specifications</h3>
              <table>
                <tbody>
                  {visibleSpecs.map((row) => (
                    <tr key={row.label}>
                      <th>{row.label}</th>
                      <td>{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {specRows.length > 6 && (
                <button
                  type="button"
                  className="pd-see-more"
                  onClick={() => setShowAllSpecs((v) => !v)}
                >
                  {showAllSpecs ? "∧ See less" : "∨ See more"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {sellerInfoOpen && (
        <div
          className="pd-seller-modal-backdrop"
          onClick={() => setSellerInfoOpen(false)}
        >
          <section
            className="pd-seller-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pd-seller-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pd-seller-dialog-header">
              <h2 id="pd-seller-dialog-title">Seller information</h2>
              <button
                type="button"
                className="pd-seller-dialog-close"
                onClick={() => setSellerInfoOpen(false)}
                aria-label="Close seller information"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            {isSellerInfoLoading ? (
              <p>Loading seller information…</p>
            ) : isSellerInfoError ? (
              <p className="pd-seller-dialog-error" role="alert">
                {sellerInfoError?.response?.data?.message ||
                  "Could not load seller information."}
              </p>
            ) : sellerInfo ? (
              <>
                <div className="pd-seller-profile">
                  <div className="pd-seller-profile__avatar">
                    {sellerInfo.avatarUrl ? (
                      <img
                        src={sellerInfo.avatarUrl}
                        alt={`${sellerInfo.username} profile`}
                      />
                    ) : (
                      <span aria-hidden="true">
                        {sellerInfo.username?.charAt(0).toUpperCase() || "S"}
                      </span>
                    )}
                  </div>
                  <div className="pd-seller-profile__identity">
                    <h3>{sellerInfo.username}</h3>
                    <p>{sellerInfo.shopName}</p>
                  </div>
                </div>
                <dl className="pd-seller-details">
                  <div>
                    <dt>Total products</dt>
                    <dd>{sellerInfo.totalProducts}</dd>
                  </div>
                  <div>
                    <dt>Member since</dt>
                    <dd>
                      {new Date(sellerInfo.memberSince).toLocaleDateString(
                        undefined,
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        }
                      )}
                    </dd>
                  </div>
                  {(sellerInfo.businessAddress ||
                    sellerInfo.businessProvince) && (
                    <div>
                      <dt>Location</dt>
                      <dd>
                        {[
                          sellerInfo.businessAddress,
                          sellerInfo.businessProvince,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </dd>
                    </div>
                  )}
                  {sellerInfo.businessPhone && (
                    <div>
                      <dt>Business phone</dt>
                      <dd>
                        <a href={`tel:${sellerInfo.businessPhone}`}>
                          {sellerInfo.businessPhone}
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>
                <Link
                  className="pd-seller-view-shop"
                  to={`/shop?sellerId=${sellerId}`}
                  onClick={() => setSellerInfoOpen(false)}
                >
                  View shop
                </Link>
              </>
            ) : (
              <p>Seller information is unavailable.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}