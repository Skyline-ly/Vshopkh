import { useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getPublicProduct } from "../../api/product";
import api from "../../api/axios";
import "../../styles/product.css";

const attrIdOf = (a) => String(a?._id || a);
const money = (n) => `$${Number(n).toFixed(2)}`;

export default function ProductDetail() {
  const { id } = useParams();
  const qc = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["public-product", id],
    queryFn: () => getPublicProduct(id),
  });

  const product = data?.data;

  const [selected, setSelected] = useState({});
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [isErr, setIsErr] = useState(false);
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [mainImage, setMainImage] = useState(null);
  const [adding, setAdding] = useState(false);
  const [missingId, setMissingId] = useState(null);

  const options = product?.options || [];
  const activeVariants = useMemo(
    () => (product?.variants || []).filter((v) => v.isActive !== false),
    [product]
  );

  // Selected variant
  const variant = useMemo(() => {
    if (!activeVariants.length) return null;
    if (!options.length) return activeVariants[0];

    const allSelected = options.every((o) => Boolean(selected[attrIdOf(o.attribute)]));
    if (!allSelected) return null;

    return (
      activeVariants.find((item) =>
        (item.combination || []).every(
          (c) => selected[attrIdOf(c.attribute)] === c.value
        )
      ) || null
    );
  }, [activeVariants, selected, options]);

  // Main image logic
  const displayImage = useMemo(() => {
    if (variant?.image?.url) return variant.image.url;

    for (const opt of options) {
      const valObj = (opt.values || []).find(
        (v) => v.value === selected[attrIdOf(opt.attribute)]
      );
      if (valObj?.image?.url) return valObj.image.url;
    }
    for (const opt of options) {
      const first = (opt.values || []).find((v) => v.image?.url);
      if (first) return first.image.url;
    }
    return activeVariants.find((v) => v.image?.url)?.image?.url || null;
  }, [variant, selected, options, activeVariants]);

  const thumbs = useMemo(() => {
    const urls = new Set();
    if (displayImage) urls.add(displayImage);
    for (const opt of options)
      for (const v of opt.values || []) if (v.image?.url) urls.add(v.image.url);
    for (const v of activeVariants) if (v.image?.url) urls.add(v.image.url);
    return [...urls].slice(0, 6);
  }, [displayImage, options, activeVariants]);

  const activeImage = mainImage || displayImage;

  // Specs
  const specRows = useMemo(() => {
    if (!product) return [];
    const rows = [];
    const brandLabel = product.brandName || product.brand?.name;
    if (brandLabel) rows.push({ label: "Brand", value: brandLabel });
    if (Array.isArray(product.specifications)) {
      for (const s of product.specifications)
        if (s?.label && s?.value) rows.push({ label: s.label, value: s.value });
    }
    return rows;
  }, [product]);

  const visibleSpecs = showAllSpecs ? specRows : specRows.slice(0, 6);

  // Stock
  const stockLabel = (() => {
    const v = options.length ? variant : activeVariants[0];
    if (options.length && !variant) return "Select all options";
    if (!v) return "Unavailable";
    if (v.stock <= 0) return "Out of stock";
    if (v.stock <= 5) return `Only ${v.stock} left`;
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

  // Lowest price for a given option value (for price hints on pills)
  const priceHint = (attrId, value) => {
    const prices = activeVariants
      .filter((v) =>
        (v.combination || []).some(
          (c) => attrIdOf(c.attribute) === attrId && c.value === value
        )
      )
      .map((v) => Number(v.price));
    if (!prices.length || product?.minPrice == null) return null;
    const delta = Math.min(...prices) - Number(product.minPrice);
    return delta > 0 ? `+${money(delta)}` : null;
  };

  // Is a value sold out given the other current selections?
  const isSoldOut = (attrId, value) => {
    const matches = activeVariants.filter((v) => {
      const combo = v.combination || [];
      if (!combo.some((c) => attrIdOf(c.attribute) === attrId && c.value === value))
        return false;
      return combo.every((c) => {
        const cid = attrIdOf(c.attribute);
        return cid === attrId || !selected[cid] || selected[cid] === c.value;
      });
    });
    return matches.length > 0 && matches.every((v) => v.stock <= 0);
  };

  const selectValue = (attrId, value) => {
    setSelected((s) => ({ ...s, [attrId]: value }));
    setQty(1);
    setMsg("");
    setMainImage(null);
    if (missingId === attrId) setMissingId(null);
  };

  const addToCart = async () => {
    if (!variant) {
      const missing = options.find((o) => !selected[attrIdOf(o.attribute)]);
      if (missing) {
        const mid = attrIdOf(missing.attribute);
        setMissingId(mid);
        document
          .getElementById(`opt-${mid}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        setIsErr(true);
        setMsg(`Please choose ${missing.attribute?.name || "an option"}`);
      } else {
        setIsErr(true);
        setMsg("This combination is not available");
      }
      return;
    }
    if (variant.stock <= 0) {
      setIsErr(true);
      return setMsg("This product is out of stock");
    }
    if (variant.stock < qty) {
      setIsErr(true);
      return setMsg("Not enough stock for this quantity");
    }

    try {
      setAdding(true);
      await api.post("/cart/add", {
        productId: product._id,
        variantId: variant._id,
        quantity: qty,
      });
      setIsErr(false);
      setMsg("Added to cart");
      qc.invalidateQueries({ queryKey: ["cart"] });
    } catch (e) {
      setIsErr(true);
      setMsg(e.response?.data?.message || "Failed to add to cart");
    } finally {
      setAdding(false);
    }
  };

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="prod-page pd-page">
        <div className="pd-layout">
          <div className="sk sk-image" />
          <div className="pd-buybox">
            <div className="sk sk-line w60" />
            <div className="sk sk-line w30" />
            <div className="sk sk-line w40 tall" />
            <div className="sk sk-line w100 tall" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="prod-page pd-page">
        <p className="alert-error" role="alert">
          {error?.response?.data?.message || "Product could not be found."}
        </p>
        <Link className="btn-outline" to="/shop">Back to shop</Link>
      </div>
    );
  }

  const canAdd = !variant || (variant.stock > 0 && variant.stock >= qty);
  const hasDiscount = variant?.compareAtPrice > variant?.price;
  const discountPct = hasDiscount
    ? Math.round((1 - variant.price / variant.compareAtPrice) * 100)
    : 0;
  const maxQty = variant?.stock || 99;

  const addLabel = adding
    ? "Adding…"
    : !variant && options.length
    ? "Select options"
    : variant?.stock <= 0
    ? "Out of stock"
    : "Add to cart";

  return (
    <div className="prod-page pd-page">
      {/* Breadcrumb */}
      <nav className="pd-breadcrumb" aria-label="Breadcrumb">
        <Link to="/shop">Shop</Link>
        {product.category?.name && (
          <>
            <span>›</span>
            <span>{product.category.name}</span>
          </>
        )}
        <span>›</span>
        <span className="current">{product.name}</span>
      </nav>

      <div className="pd-layout">
        {/* LEFT: Gallery */}
        <div className="pd-gallery">
          <div className="pd-main-image">
            {activeImage ? (
              <img src={activeImage} alt={product.name} />
            ) : (
              <div className="pd-image-placeholder">No image</div>
            )}
            {hasDiscount && <span className="pd-corner-badge">-{discountPct}%</span>}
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

        {/* RIGHT: Buy box */}
        <div className="pd-buybox">
          <h1 className="pd-title">{product.name}</h1>

          {product.seller?.username && (
            <div className="pd-seller">
              <span className="pd-avatar">
                {product.seller.username[0].toUpperCase()}
              </span>
              <span>
                Sold by <b>{product.seller.username}</b>
              </span>
              <span className="pd-verified">✔ Verified</span>
              {product.seller?._id && (
                <Link
                  className="btn-outline"
                  to={`/chat?sellerId=${product.seller._id}&productId=${product._id}`}
                >
                  Chat with seller
                </Link>
              )}
            </div>
          )}

          {/* Price */}
          <div className="pd-price-row">
            <span className="pd-price">
              {variant
                ? money(variant.price)
                : product.minPrice != null
                ? `From ${money(product.minPrice)}`
                : "—"}
            </span>
            {hasDiscount && (
              <>
                <span className="pd-compare">{money(variant.compareAtPrice)}</span>
                <span className="pd-badge">Save {discountPct}%</span>
              </>
            )}
          </div>

          {/* Stock */}
          <p className={`pd-stock pd-stock-${stockTone}`}>
            <i className="dot" /> {stockLabel}
          </p>

          {/* Options */}
          {options.map((opt) => {
            const attrId = attrIdOf(opt.attribute);
            const attrName = opt.attribute?.name || "Option";
            const chosen = selected[attrId];
            const hasImages = (opt.values || []).some((v) => v.image?.url);

            return (
              <div
                key={attrId}
                id={`opt-${attrId}`}
                className={`pd-option ${missingId === attrId ? "missing" : ""}`}
              >
                <div className="pd-option-label">
                  {attrName}
                  {chosen && <span className="pd-option-value">: {chosen}</span>}
                </div>

                <div className={`pd-option-values ${hasImages ? "swatches" : "pills"}`}>
                  {(opt.values || []).map((val) => {
                    const active = chosen === val.value;
                    const soldOut = isSoldOut(attrId, val.value);
                    const hint = priceHint(attrId, val.value);

                    if (hasImages && val.image?.url) {
                      return (
                        <button
                          key={val._id || val.value}
                          type="button"
                          title={val.value}
                          className={`pd-swatch ${active ? "active" : ""} ${soldOut ? "soldout" : ""}`}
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
                        className={`pd-pill ${active ? "active" : ""} ${soldOut ? "soldout" : ""}`}
                        onClick={() => selectValue(attrId, val.value)}
                      >
                        {val.value}
                        {hint && <small>{hint}</small>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Quantity + CTA */}
          <div className="pd-actions">
            <div className="pd-quantity">
              <button
                type="button"
                className="pd-qty-btn"
                aria-label="Decrease quantity"
                disabled={qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <input
                type="number"
                min={1}
                max={maxQty}
                value={qty}
                onChange={(e) => {
                  const n = Math.max(1, Number(e.target.value) || 1);
                  setQty(Math.min(n, maxQty));
                }}
              />
              <button
                type="button"
                className="pd-qty-btn"
                aria-label="Increase quantity"
                disabled={variant ? qty >= variant.stock : false}
                onClick={() =>
                  setQty((q) => (variant ? Math.min(variant.stock, q + 1) : q + 1))
                }
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn-primary"
              disabled={adding || (variant && !canAdd)}
              onClick={addToCart}
            >
              {addLabel}
            </button>
          </div>

          {msg && (
            <div className={isErr ? "alert-error" : "alert-success"} role="alert">
              {msg}
              {!isErr && (
                <>
                  {" "}
                  <Link to="/cart">View cart</Link>
                </>
              )}
            </div>
          )}

          <ul className="pd-trust">
            <li>🔒 Secure checkout</li>
            <li>↩ 7-day returns</li>
            <li>🚚 Fast shipping</li>
          </ul>
        </div>
      </div>

      {/* Description */}
      {product.description && (
        <section className="pd-description">
          <h2>About this item</h2>
          <p>{product.description}</p>
        </section>
      )}

      {/* Specifications */}
      {specRows.length > 0 && (
        <section className="pd-specifications">
          <h2>Specifications</h2>
          <table>
            <tbody>
              {visibleSpecs.map((row, i) => (
                <tr key={`${row.label}-${i}`}>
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
        </section>
      )}
    </div>
  );
}