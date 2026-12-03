import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import {
  getMyWishlist,
  removeFromWishlist,
} from "../../api/wishlist";
import "../../styles/productCard.css";
import "../../styles/wishlist.css";

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

export default function WishlistPage() {
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["wishlist"],
    queryFn: getMyWishlist,
  });

  const removeMutation = useMutation({
    mutationFn: removeFromWishlist,
    onSuccess: () => {
      setError("");
      qc.invalidateQueries({ queryKey: ["wishlist"] });
    },
    onError: (err) => {
      setError(err.response?.data?.message || "Could not update wishlist");
    },
  });

  const items = data?.data?.items || [];

  if (isLoading) {
    return <div className="wishlist-page">Loading wishlist...</div>;
  }

  return (
    <div className="wishlist-page">
      <div className="wishlist-header">
        <div>
          <h1>My Wishlist</h1>
          <p>{items.length} saved item(s)</p>
        </div>
        <Link className="btn" to="/shop">
          Continue shopping
        </Link>
      </div>

      {error && (
        <p className="wishlist-error" role="alert">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <div className="wishlist-empty">
          <Heart size={34} strokeWidth={1.5} aria-hidden="true" />
          <h2>Your wishlist is empty</h2>
          <p>Save products you love and find them here anytime.</p>
          <Link className="btn btn-primary" to="/shop">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="wishlist-grid">
          {items.map((item) => (
            <article
              className={`product-card wishlist-card ${
                item.isSoldOut ? "product-card--sold-out" : ""
              }`}
              key={item._id}
            >
              <Link
                className="product-card__link wishlist-card__link"
                to={`/products/${item._id}`}
              >
                <div className="product-card__media wishlist-card__media">
                  {item.image?.url ? (
                    <img src={item.image.url} alt={item.name} loading="lazy" />
                  ) : (
                    <div className="product-card__placeholder">
                      <span>Image unavailable</span>
                    </div>
                  )}
                  <span className="product-card__brand-tag">
                    {item.brandName || item.brand?.name || "Marketplace"}
                  </span>
                  {item.isSoldOut && (
                    <span className="product-card__sold-out">Sold out</span>
                  )}
                </div>
                <div className="product-card__body wishlist-card__body">
                  <div className="product-card__info">
                    <h3 title={item.name}>{item.name}</h3>
                    <p className="product-card__brand">
                      {item.brandName || item.brand?.name || "Marketplace"}
                    </p>
                  </div>
                  <div className="product-card__footer">
                    <div>
                      <span className="product-card__price-label">Price</span>
                      <p className="product-card__price">
                        {item.minPrice == null
                          ? "Price unavailable"
                          : item.minPrice === item.maxPrice
                          ? money(item.minPrice)
                          : `From ${money(item.minPrice)}`}
                      </p>
                    </div>
                    <span className="product-card__arrow" aria-hidden="true">
                      →
                    </span>
                  </div>
                </div>
              </Link>
              <button
                type="button"
                className="product-card__wishlist is-active"
                disabled={removeMutation.isPending}
                onClick={() => removeMutation.mutate(item._id)}
                aria-label={`Remove ${item.name} from wishlist`}
              >
                <Heart size={17} fill="currentColor" aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
