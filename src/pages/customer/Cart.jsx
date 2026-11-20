import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getMyCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from "../../api/apiendpoint";
import "./Cart.css";

const Cart = () => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null); // itemId being updated

  const fetchCart = async () => {
    try {
      setLoading(true);
      const res = await getMyCart();
      setCart(res.data.data);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to load cart");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleQuantityChange = async (itemId, newQty) => {
    if (newQty < 1) return;

    try {
      setUpdating(itemId);
      await updateCartItem(itemId, newQty);
      await fetchCart();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update quantity");
    } finally {
      setUpdating(null);
    }
  };

  const handleRemove = async (itemId) => {
    if (!window.confirm("Remove this item from cart?")) return;

    try {
      await removeFromCart(itemId);
      await fetchCart();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to remove item");
    }
  };

  const handleClearCart = async () => {
    if (!window.confirm("Clear entire cart?")) return;

    try {
      await clearCart();
      await fetchCart();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to clear cart");
    }
  };

  if (loading) {
    return (
      <div className="cart-page">
        <p className="loading-text">Loading cart...</p>
      </div>
    );
  }

  const items = cart?.items || [];
  const totalItems = cart?.totalItems || 0;
  const totalPrice = cart?.totalPrice || 0;

  return (
    <div className="cart-page">
      <div className="cart-header">
        <h1>Your Cart</h1>
        {items.length > 0 && (
          <button className="btn btn-clear" onClick={handleClearCart}>
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty</h2>
          <p>Looks like you haven’t added anything yet.</p>
          <Link to="/products" className="btn btn-primary">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          {/* Items */}
          <div className="cart-items">
            {items.map((item) => (
              <div className="cart-item" key={item._id}>
                <div className="item-image">
                  <img
                    src={item.product?.image?.url || "https://via.placeholder.com/120"}
                    alt={item.product?.name}
                  />
                </div>

                <div className="item-info">
                  <Link
                    to={`/product/${item.product?._id}`}
                    className="item-name"
                  >
                    {item.product?.name}
                  </Link>

                  <div className="item-price">
                    ${Number(item.price).toFixed(2)}
                  </div>

                  <div className="item-actions">
                    <div className="quantity-control">
                      <button
                        disabled={updating === item._id}
                        onClick={() =>
                          handleQuantityChange(item._id, item.quantity - 1)
                        }
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        disabled={updating === item._id}
                        onClick={() =>
                          handleQuantityChange(item._id, item.quantity + 1)
                        }
                      >
                        +
                      </button>
                    </div>

                    <button
                      className="btn-remove"
                      onClick={() => handleRemove(item._id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="item-total">
                  ${(item.price * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="cart-summary">
            <h3>Order Summary</h3>

            <div className="summary-row">
              <span>Items ({totalItems})</span>
              <span>${totalPrice.toFixed(2)}</span>
            </div>

            <div className="summary-row">
              <span>Shipping</span>
              <span>Calculated at checkout</span>
            </div>

            <div className="summary-total">
              <span>Total</span>
              <span>${totalPrice.toFixed(2)}</span>
            </div>

            <button className="btn btn-checkout">
              Proceed to Checkout
            </button>

            <Link to="/products" className="continue-shopping">
              ← Continue Shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;