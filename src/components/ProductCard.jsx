
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { useAuth } from "../context/auth";
import { getMyWishlist, toggleWishlist } from "../api/wishlist";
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
  const { user } = useAuth();
  const qc = useQueryClient();
  const [wishlistError, setWishlistError] = useState("");
  const { data: wishlistRes } = useQuery({
    queryKey: ["wishlist"],
    queryFn: getMyWishlist,
    enabled: user?.role === "customer",
  });

  const wishlisted = (wishlistRes?.data?.items || []).some(
    (product) => product._id === item._id
  );

  const brand =
    item.brandName || item.brand?.name || "Marketplace";

  const handleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) return;
    setWishlistError("");
    try {
      await toggleWishlist(item._id);
      qc.invalidateQueries({ queryKey: ["wishlist"] });
    } catch (error) {
      setWishlistError(
        error.response?.data?.message || "Could not update wishlist"
      );
    }
  };

  return (
    <article
      className={`product-card ${
        item.isSoldOut ? "product-card--sold-out" : ""
      }`}
    >
      {user?.role === "customer" && (
        <button
          type="button"
          className={`product-card__wishlist ${
            wishlisted ? "is-active" : ""
          }`}
          onClick={handleWishlist}
          aria-label={
            wishlisted
              ? `Remove ${item.name} from wishlist`
              : `Add ${item.name} to wishlist`
          }
          title={wishlistError || (wishlisted ? "Remove from wishlist" : "Add to wishlist")}
        >
          <Heart
            size={18}
            strokeWidth={2}
            fill={wishlisted ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      )}

      <Link
        to={`/products/${item._id}`}
        className="product-card__link"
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
    </article>
  );
}
