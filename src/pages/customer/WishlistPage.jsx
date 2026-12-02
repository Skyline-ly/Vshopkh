import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import {
  getMyWishlist,
  removeFromWishlist,
} from "../../api/wishlist";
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
            <article className="wishlist-card" key={item._id}>
              <Link className="wishlist-card__link" to={`/products/${item._id}`}>
                <div className="wishlist-card__media">
                  {item.image?.url ? (
                    <img src={item.image.url} alt={item.name} loading="lazy" />
                  ) : (
                    <span>Image unavailable</span>
                  )}
                </div>
                <div className="wishlist-card__body">
                  <p className="wishlist-card__brand">
                    {item.brandName || item.brand?.name || "Marketplace"}
                  </p>
                  <h2>{item.name}</h2>
                  <p className="wishlist-card__price">
                    {item.minPrice == null
                      ? "Price unavailable"
                      : item.minPrice === item.maxPrice
                      ? money(item.minPrice)
                      : `From ${money(item.minPrice)}`}
                  </p>
                  {item.isSoldOut && (
                    <span className="wishlist-card__sold">Sold out</span>
                  )}
                </div>
              </Link>
              <button
                type="button"
                className="wishlist-card__remove"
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
