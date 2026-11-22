import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getMyCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from "../../api/cart";
import "../../styles/cart.css";

export default function CartPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [errMsg, setErrMsg] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["cart"],
    queryFn: getMyCart,
  });

  const cartData = data?.data || { items: [], totalItems: 0, totalPrice: 0 };
  const items = cartData.items || [];

  const handleError = (err) => {
    setErrMsg(err.response?.data?.message || "Cart action failed");
  };

  const mutateQty = useMutation({
    mutationFn: ({ itemId, quantity }) => updateCartItem(itemId, quantity),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: handleError,
  });

  const mutateRemove = useMutation({
    mutationFn: (itemId) => removeFromCart(itemId),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: handleError,
  });

  const mutateClear = useMutation({
    mutationFn: () => clearCart(),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: handleError,
  });

  if (isLoading) return <div className="cart-page">Loading cart…</div>;

  return (
    <div className="cart-page">
      <div className="cart-header">
        <div>
          <h1>Shopping Cart</h1>
          <p className="cart-subtitle">
            {cartData.totalItems} item(s) in your cart
          </p>
        </div>

        <div className="cart-header-actions">
          <Link to="/shop" className="btn-cart-secondary">
            ← Continue Shopping
          </Link>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Remove all items from your cart?")) {
                  mutateClear.mutate();
                }
              }}
              className="btn-cart-danger"
              disabled={mutateClear.isPending}
            >
              Clear Cart
            </button>
          )}
        </div>
      </div>

      {errMsg && <div className="cart-alert-error">{errMsg}</div>}

      {items.length === 0 ? (
        <div className="cart-empty-card">
          <h3>Your cart is empty</h3>
          <p>Browse our shop and select product variants to add them here.</p>
          <Link to="/shop" className="btn-cart-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
       
          <div className="cart-items-col">
            {items.map((item) => {
              const variantLabel = (item.combination || [])
                .map((c) => c.value)
                .filter(Boolean)
                .join(" / ");

              return (
                <div key={item._id} className="cart-item-card">
                  {item.image?.url ? (
                    <img
                      src={item.image.url}
                      alt={item.name}
                      className="cart-item-img"
                    />
                  ) : (
                    <div className="cart-item-placeholder">No Image</div>
                  )}

                  <div className="cart-item-info">
                    <Link
                      to={`/products/${item.productId}`}
                      className="cart-item-title"
                    >
                      {item.name}
                    </Link>

                    {variantLabel && (
                      <p className="cart-item-variant">{variantLabel}</p>
                    )}

                    <p className="cart-item-price">
                      ${Number(item.price).toFixed(2)} each ·{" "}
                      <span className="cart-stock-hint">
                        {item.stock} available
                      </span>
                    </p>
                  </div>

                 
                  <div className="cart-qty-box">
                    <button
                      type="button"
                      className="qty-btn"
                      disabled={item.quantity <= 1 || mutateQty.isPending}
                      onClick={() =>
                        mutateQty.mutate({
                          itemId: item._id,
                          quantity: item.quantity - 1,
                        })
                      }
                    >
                      −
                    </button>
                    <span className="qty-value">{item.quantity}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      disabled={
                        item.quantity >= item.stock || mutateQty.isPending
                      }
                      onClick={() =>
                        mutateQty.mutate({
                          itemId: item._id,
                          quantity: item.quantity + 1,
                        })
                      }
                    >
                      +
                    </button>
                  </div>

                  <div className="cart-item-right">
                    <div className="cart-item-subtotal">
                      ${Number(item.subtotal).toFixed(2)}
                    </div>
                    <button
                      type="button"
                      className="btn-remove-item"
                      disabled={mutateRemove.isPending}
                      onClick={() => mutateRemove.mutate(item._id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

       
          <div className="cart-summary-card">
            <h3>Order Summary</h3>

            <div className="summary-row">
              <span>Items ({cartData.totalItems})</span>
              <span>${Number(cartData.totalPrice || 0).toFixed(2)}</span>
            </div>

            <div className="summary-row">
              <span>Shipping</span>
              <span>Calculated at checkout</span>
            </div>

            <div className="summary-divider" />

            <div className="summary-row total">
              <span>Total</span>
              <span>${Number(cartData.totalPrice || 0).toFixed(2)}</span>
            </div>

            <button
              type="button"
              className="btn-checkout"
              onClick={() => navigate("/checkout")}
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
