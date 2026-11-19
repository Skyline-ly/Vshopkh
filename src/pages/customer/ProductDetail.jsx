import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPublicProduct } from "../../api/apiendpoint";


const ProductDetail = () => {
  const { productId } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState({}); 
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getPublicProduct(productId);
        setProduct(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || "Product not found");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [productId]);

  const options = product?.options || [];
  const variants = product?.variants || [];

  const allSelected =
    options.length > 0 &&
    options.every((opt) => selected[opt.attribute._id]);

  // Find exact matching variant
  const matchedVariant = useMemo(() => {
    if (!allSelected || !variants.length) return null;

    return (
      variants.find((v) =>
        v.combination.every(
          (c) => selected[c.attribute._id || c.attribute] === c.valueSlug ||
                 selected[c.attribute._id || c.attribute] === c.slug ||
                 selected[String(c.attribute._id || c.attribute)] === (c.valueSlug || c.slug || c.value)
        )
      ) || null
    );
  }, [allSelected, variants, selected, options]);

  // Safer match helper (handles different shapes of combination)
  const findMatchedVariant = () => {
    if (!allSelected) return null;

    return variants.find((v) => {
      return options.every((opt) => {
        const attrId = String(opt.attribute._id);
        const selectedSlug = selected[attrId];
        const comboItem = (v.combination || []).find(
          (c) => String(c.attribute?._id || c.attribute) === attrId
        );
        if (!comboItem) return false;
        const val =
          comboItem.valueSlug ||
          comboItem.slug ||
          (comboItem.value && String(comboItem.value).toLowerCase().replace(/\s+/g, "-"));
        return val === selectedSlug;
      });
    }) || null;
  };

  const currentVariant = findMatchedVariant();

  // Price display
  const priceInfo = useMemo(() => {
    if (currentVariant) {
      return {
        price: currentVariant.price,
        compareAt: currentVariant.compareAtPrice,
        isRange: false,
      };
    }
    const prices = variants
      .filter((v) => v.isActive !== false)
      .map((v) => Number(v.price) || 0)
      .filter((p) => p > 0);
    if (!prices.length) {
      return {
        price: product?.minPrice ?? 0,
        max: product?.maxPrice,
        isRange: true,
      };
    }
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return {
      price: min,
      max,
      isRange: min !== max,
    };
  }, [currentVariant, variants, product]);

  // Main image
  const mainImage =
    currentVariant?.image?.url ||
    product?.image?.url ||
    options
      .flatMap((o) => o.values || [])
      .find((v) => v.image?.url)?.image?.url ||
    null;

  // Stock message
  const stockMsg = (() => {
    if (!allSelected) return "Select all options to see availability.";
    if (!currentVariant) return "This combination is not available.";
    const stock = Number(currentVariant.stock) || 0;
    if (stock <= 0) return "Out of stock";
    if (stock <= 5) return `Only ${stock} left`;
    return "In stock";
  })();

  const canAddToCart =
    allSelected &&
    currentVariant &&
    Number(currentVariant.stock) > 0;

  // Is a specific option value available given current selection?
  const isValueAvailable = (attributeId, valueSlug) => {
    const trial = { ...selected, [attributeId]: valueSlug };

    // Check if any variant matches the partial selection and has stock
    return variants.some((v) => {
      if (v.isActive === false) return false;
      if ((Number(v.stock) || 0) <= 0) return false;

      return Object.entries(trial).every(([attrId, slug]) => {
        const item = (v.combination || []).find(
          (c) => String(c.attribute?._id || c.attribute) === String(attrId)
        );
        if (!item) return false;
        const val =
          item.valueSlug ||
          item.slug ||
          (item.value &&
            String(item.value).toLowerCase().replace(/\s+/g, "-"));
        return val === slug;
      });
    });
  };

  const handleSelect = (attributeId, valueSlug) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[attributeId] === valueSlug) {
        delete next[attributeId]; // toggle off
      } else {
        next[attributeId] = valueSlug;
      }
      return next;
    });
    setQty(1);
  };

  const handleAddToCart = () => {
    if (!canAddToCart) return;
    // Replace with your cart logic
    console.log("Add to cart", {
      productId: product._id,
      variant: currentVariant,
      quantity: qty,
    });
    alert("Added to cart (wire up your cart here)");
  };

  if (loading) return <p style={{ padding: 24 }}>Loading…</p>;
  if (error) return <p style={{ padding: 24, color: "crimson" }}>{error}</p>;
  if (!product) return null;

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 16px" }}>
      <Link to="/products" style={{ display: "inline-block", marginBottom: 20 }}>
        ← Back to shop
      </Link>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(280px, 1fr) 1fr",
          gap: 32,
          alignItems: "start",
        }}
      >
        {/* Image */}
        <div
          style={{
            background: "#f5f5f5",
            borderRadius: 8,
            overflow: "hidden",
            aspectRatio: "1",
          }}
        >
          {mainImage ? (
            <img
              src={mainImage}
              alt={product.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#999",
              }}
            >
              No image
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <div style={{ fontSize: 13, color: "#666", marginBottom: 4 }}>
            {product.category?.name}
          </div>
          <h1 style={{ margin: "0 0 8px", fontSize: 28 }}>{product.name}</h1>
          <div style={{ marginBottom: 16, color: "#555" }}>
            Sold by {product.seller?.name || "Seller"}
          </div>

          {/* Price */}
          <div style={{ fontSize: 22, fontWeight: 600, marginBottom: 20 }}>
            {priceInfo.isRange ? (
              <>
                ${Number(priceInfo.price).toFixed(2)}
                {priceInfo.max != null &&
                  ` – $${Number(priceInfo.max).toFixed(2)}`}
              </>
            ) : (
              <>
                ${Number(priceInfo.price).toFixed(2)}
                {priceInfo.compareAt != null &&
                  priceInfo.compareAt > priceInfo.price && (
                    <span
                      style={{
                        marginLeft: 10,
                        fontSize: 16,
                        color: "#888",
                        textDecoration: "line-through",
                        fontWeight: 400,
                      }}
                    >
                      ${Number(priceInfo.compareAt).toFixed(2)}
                    </span>
                  )}
              </>
            )}
          </div>

          {/* Options */}
          {options.map((opt) => {
            const attrId = String(opt.attribute._id);
            return (
              <div key={attrId} style={{ marginBottom: 18 }}>
                <div style={{ fontWeight: 500, marginBottom: 8 }}>
                  {opt.attribute.name}
                  {selected[attrId] && (
                    <span style={{ fontWeight: 400, color: "#666" }}>
                      {": "}
                      {
                        (opt.values || []).find(
                          (v) => (v.slug || createSlugFallback(v.value)) === selected[attrId]
                        )?.value
                      }
                    </span>
                  )}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {(opt.values || []).map((val) => {
                    const slug = val.slug || createSlugFallback(val.value);
                    const isSelected = selected[attrId] === slug;
                    const available = isValueAvailable(attrId, slug);

                    return (
                      <button
                        key={slug}
                        type="button"
                        disabled={!available && !isSelected}
                        onClick={() => handleSelect(attrId, slug)}
                        style={{
                          padding: "8px 14px",
                          border: isSelected
                            ? "2px solid #222"
                            : "1px solid #ccc",
                          borderRadius: 6,
                          background: isSelected ? "#f0f0f0" : "#fff",
                          cursor: available || isSelected ? "pointer" : "not-allowed",
                          opacity: available || isSelected ? 1 : 0.45,
                          textDecoration:
                            !available && !isSelected ? "line-through" : "none",
                        }}
                      >
                        {val.value}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Stock */}
          <p
            style={{
              margin: "12px 0 16px",
              color:
                stockMsg.includes("Out") || stockMsg.includes("not available")
                  ? "#c00"
                  : "#333",
            }}
          >
            {stockMsg}
          </p>

          {/* Qty + Add to cart */}
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <input
              type="number"
              min={1}
              max={currentVariant ? Number(currentVariant.stock) || 1 : 1}
              value={qty}
              onChange={(e) =>
                setQty(Math.max(1, Number(e.target.value) || 1))
              }
              disabled={!canAddToCart}
              style={{ width: 64, padding: 8 }}
            />
            <button
              type="button"
              disabled={!canAddToCart}
              onClick={handleAddToCart}
              style={{
                padding: "10px 24px",
                background: canAddToCart ? "#222" : "#aaa",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: canAddToCart ? "pointer" : "not-allowed",
              }}
            >
              Add to cart
            </button>
          </div>
        </div>
      </div>

      {/* Description */}
      {product.description && (
        <div style={{ marginTop: 40, borderTop: "1px solid #eee", paddingTop: 24 }}>
          <h2 style={{ marginBottom: 12 }}>Description</h2>
          <p style={{ lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
            {product.description}
          </p>
        </div>
      )}
    </div>
  );
};

function createSlugFallback(str = "") {
  return String(str)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export default ProductDetail;