
import { Link } from "react-router-dom";
import "../styles/productCard.css";

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

function getPrice(item) {
  if (item.minPrice == null) return "Price unavailable";

  if (item.minPrice === item.maxPrice) {
    return money(item.minPrice);
  }

  return `From ${money(item.minPrice)}`;
}

export default function ProductCard({ item }) {
  const brand =
    item.brandName || item.brand?.name || "Marketplace";

  return (
    <Link
      to={`/products/${item._id}`}
      className={`product-card ${
        item.isSoldOut ? "product-card--sold-out" : ""
      }`}
    >
      <div className="product-card__media">
        {item.image?.url ? (
          <img
            src={item.image.url}
            alt={item.name || "Product"}
            loading="lazy"
          />
        ) : (
          <div className="product-card__placeholder">
            <span>Image unavailable</span>
          </div>
        )}

        <span className="product-card__brand-tag">
          {brand}
        </span>

        {item.isSoldOut && (
          <span className="product-card__sold-out">
            Sold out
          </span>
        )}
      </div>

      <div className="product-card__body">
        <div className="product-card__info">
          <h3 title={item.name}>{item.name}</h3>
          <p className="product-card__brand">
            {brand}
          </p>
        </div>

        <div className="product-card__footer">
          <div>
            <span className="product-card__price-label">
              Price
            </span>
            <p className="product-card__price">
              {getPrice(item)}
            </p>
          </div>

          <span className="product-card__arrow">
            →
          </span>
        </div>
      </div>
    </Link>
  );
}
