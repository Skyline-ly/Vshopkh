import { Link } from "react-router-dom";

const ProductCard = ({ product }) => {
  const {
    _id,
    name,
    image,
    minPrice,
    maxPrice,
    category,
    seller,
    isSoldOut,
  } = product;

  const priceText =
    minPrice != null && maxPrice != null && minPrice !== maxPrice
      ? `$${Number(minPrice).toFixed(2)} – $${Number(maxPrice).toFixed(2)}`
      : `$${Number(minPrice ?? maxPrice ?? 0).toFixed(2)}`;

  return (
    <Link
      to={`/products/${_id}`}
      style={{
        textDecoration: "none",
        color: "inherit",
        border: "1px solid #e5e5e5",
        borderRadius: 8,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        background: "#fff",
      }}
    >
      <div style={{ position: "relative", aspectRatio: "1", background: "#f5f5f5" }}>
        {image?.url ? (
          <img
            src={image.url}
            alt={name}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <div
            style={{
              width: "100%",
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
        {isSoldOut && (
          <span
            style={{
              position: "absolute",
              top: 8,
              left: 8,
              background: "#c00",
              color: "#fff",
              fontSize: 12,
              padding: "2px 8px",
              borderRadius: 4,
            }}
          >
            Sold out
          </span>
        )}
      </div>

      <div style={{ padding: "12px 14px" }}>
        <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>
          {category?.name || "—"}
        </div>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>{name}</div>
        <div style={{ fontWeight: 500, marginBottom: 4 }}>{priceText}</div>
        <div style={{ fontSize: 13, color: "#555" }}>
          by {seller?.name || "Seller"}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;