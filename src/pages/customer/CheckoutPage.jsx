import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getMyCart } from "../../api/cart";
import { createOrderFromCart } from "../../api/order";
import BakongKhqrModal from "../../components/BakongKhqrModal";
import "../../styles/product.css";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [qrOrderData, setQrOrderData] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  const { data: cartRes, isLoading } = useQuery({
    queryKey: ["cart"],
    queryFn: getMyCart,
  });

  const cart = cartRes?.data;
  const items = cart?.items || [];

  const checkoutMut = useMutation({
    mutationFn: () => createOrderFromCart(),
    onSuccess: (res) => {
      setErrMsg("");
      setQrOrderData(res.data);
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to generate KHQR order"),
  });

  if (isLoading) return <div className="prod-page">Loading checkout…</div>;

  if (items.length === 0 && !qrOrderData) {
    return (
      <div className="prod-page">
        <div className="prod-empty">
          <h3>Your cart is empty</h3>
          <Link to="/shop" className="btn btn-primary">
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="prod-page" style={{ maxWidth: 680, margin: "0 auto" }}>
      <div className="prod-header">
        <h1>Checkout (Bakong KHQR)</h1>
        <Link to="/cart" className="btn">
          ← Back to Cart
        </Link>
      </div>

      {errMsg && <p className="alert-error">{errMsg}</p>}

      <div className="prod-card">
        <h3 style={{ marginTop: 0 }}>Order Summary</h3>

        <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
          {items.map((item) => (
            <div
              key={item.variant || item._id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: 8,
              }}
            >
              <span>
                <strong>{item.product?.name || item.name}</strong> × {item.quantity}
              </span>
              <strong>
                ${Number(item.subtotal || item.price * item.quantity).toFixed(2)}
              </strong>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 18,
            fontWeight: 800,
            marginBottom: 16,
          }}
        >
          <span>Total Amount</span>
          <span>${Number(cart?.subtotal || 0).toFixed(2)} USD</span>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: "100%", padding: "12px 16px" }}
          disabled={checkoutMut.isPending}
          onClick={() => checkoutMut.mutate()}
        >
          {checkoutMut.isPending
            ? "Generating Bakong KHQR…"
            : "Place Order & Generate KHQR"}
        </button>
      </div>

      <BakongKhqrModal
        orderData={qrOrderData}
        onSuccess={() => {
          setQrOrderData(null);
          qc.invalidateQueries({ queryKey: ["cart"] });
          qc.invalidateQueries({ queryKey: ["my-orders"] });
          navigate("/orders");
        }}
        onClose={() => setQrOrderData(null)}
      />
    </div>
  );
}
