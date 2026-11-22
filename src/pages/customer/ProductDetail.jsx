import { useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getPublicProduct } from "../../api/product";
import api from "../../api/axios";
import "../../styles/product.css";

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

  const variant = useMemo(() => {
    const activeVariants = (product?.variants || []).filter(
      (item) => item.isActive !== false
    );
    if (!activeVariants.length) return null;

    const options = product.options || [];
    if (!options.length) return activeVariants[0];

    const allOptionsSelected = options.every((option) => {
      const attributeId = String(option.attribute?._id || option.attribute);
      return Boolean(selected[attributeId]);
    });
    if (!allOptionsSelected) return null;

    return activeVariants.find((item) =>
      (item.combination || []).every((choice) => {
        const attributeId = String(
          choice.attribute?._id || choice.attribute
        );
        return selected[attributeId] === choice.value;
      })
    );
  }, [product, selected]);


  const displayImage = useMemo(() => {
    if (variant?.image?.url) return variant.image.url;
    for (const opt of product?.options || []) {
      const attrId = String(opt.attribute?._id || opt.attribute);
      const valObj = (opt.values || []).find((v) => v.value === selected[attrId]);
      if (valObj?.image?.url) return valObj.image.url;
    }
    for (const opt of product?.options || []) {
      const firstImg = (opt.values || []).find((v) => v.image?.url);
      if (firstImg) return firstImg.image.url;
    }
    return null;
  }, [product, variant, selected]);

  const addToCart = async () => {
    if (!variant) {
      setIsErr(true);
      setMsg("Select all options");
      return;
    }
    try {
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

  return (
    <div className="prod-page" style={{ maxWidth: 900 }}>
      <div className="prod-header">
        <h1>{product.name}</h1>
        <Link className="btn" to="/shop">
          ← Back to Shop
        </Link>
      </div>

      {displayImage && (
        <img
          src={displayImage}
          alt={product.name}
          style={{
            width: 280,
            height: 280,
            objectFit: "cover",
            borderRadius: 12,
            marginBottom: 16,
          }}
        />
      )}

      <p className="prod-meta">{product.description}</p>
      <p>{product.seller?.username && `Sold by ${product.seller.username}`}</p>

      {(product.options || []).map((opt) => (
        <div
          key={opt.attribute?._id || opt.attribute}
          style={{ marginBottom: 12 }}
        >
          <strong>{opt.attribute?.name || "Option"}</strong>
          <div className="prod-actions" style={{ marginTop: 6 }}>
            {(opt.values || []).map((val) => {
              const attrId = String(opt.attribute?._id || opt.attribute);
              const active = selected[attrId] === val.value;
              return (
                <button
                  key={val._id || val.value}
                  className={`btn ${active ? "btn-active" : ""}`}
                  onClick={() => {
                    setSelected((s) => ({ ...s, [attrId]: val.value }));
                    setQty(1);
                  }}
                >
                  {val.value}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="prod-card">
        <p>
          Price:{" "}
          <b>
            {variant
              ? `$${variant.price}`
              : product.minPrice != null
              ? `From $${product.minPrice}`
              : "—"}
          </b>
        </p>
        <p>Stock: {variant ? variant.stock : "Select options"}</p>
        <input
          type="number"
          min={1}
          max={variant?.stock || 1}
          value={qty}
          onChange={(e) => {
            const max = variant?.stock || 1;
            const val = Math.max(1, Number(e.target.value) || 1);
            setQty(Math.min(max, val));
          }}
          style={{ width: 80 }}
        />
        <button
          type="button"
          className="btn btn-primary"
          disabled={!variant || variant.stock < qty}
          onClick={addToCart}
          style={{ marginLeft: 8 }}
        >
          Add to cart
        </button>
        {msg && <p className={isErr ? "msg-danger" : "msg-ok"}>{msg}</p>}
      </div>
    </div>
  );
}
