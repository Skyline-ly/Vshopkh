import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getMyCart } from "../../api/cart";
import { createOrder, createPayWayPayment } from "../../api/order";
import api from "../../api/axios";
import PayWayModal from "../../components/PayWayModal";


export default function CheckoutPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [selectedDeliveryId, setSelectedDeliveryId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("ABA_KHQR");
  const [paywayData, setPaywayData] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  const { data: cartRes, isLoading: cartLoading } = useQuery({
    queryKey: ["cart"],
    queryFn: getMyCart,
  });

  const { data: profileRes, isLoading: profLoading } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.get("/user/me").then((r) => r.data),
  });

  const { data: delivRes, isLoading: delivLoading } = useQuery({
    queryKey: ["public-deliveries"],
    queryFn: () => api.get("/delivery/public").then((r) => r.data),
  });

  const cart = cartRes?.data;
  const items = cart?.items || [];
  const addresses = profileRes?.data?.addresses || [];
  const deliveries = delivRes?.data || [];

  useEffect(() => {
    if (!selectedAddressId && addresses.length > 0) {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      setSelectedAddressId(def._id);
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (!selectedDeliveryId && deliveries.length > 0) {
      setSelectedDeliveryId(deliveries[0]._id);
    }
  }, [deliveries, selectedDeliveryId]);

  const placeOrderMut = useMutation({
    mutationFn: () =>
      createOrder({
        addressId: selectedAddressId,
        deliveryId: selectedDeliveryId,
        paymentMethod,
      }),
    onSuccess: async (res) => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["cart"] });
      qc.invalidateQueries({ queryKey: ["my-orders"] });

      const firstOrder = res?.data?.orders?.[0];
      if (paymentMethod === "ABA_KHQR" && firstOrder?._id) {
        try {
          const pwRes = await createPayWayPayment(firstOrder._id);
          setPaywayData(pwRes);
        } catch (e) {
          setErrMsg(
            e.response?.data?.message ||
              "Order created, but failed to load ABA KHQR. You can pay from My Orders."
          );
          navigate("/orders");
        }
      } else {
        navigate("/orders");
      }
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to place order"),
  });

  if (cartLoading || profLoading || delivLoading) {
    return <div className="ord-page">Loading checkout…</div>;
  }

  if (items.length === 0 && !paywayData) {
    return (
      <div className="ord-page">
        <div className="ord-empty">
          <h3>Your cart is empty</h3>
          <Link to="/shop" className="btn-ord-primary">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const chosenDelivery = deliveries.find((d) => d._id === selectedDeliveryId);
  const itemsSubtotal = Number(cart?.subtotal || 0);
  const deliveryFee = Number(chosenDelivery?.fee || 0);
  const grandTotal = (itemsSubtotal + deliveryFee).toFixed(2);

  return (
    <div className="ord-page">
      <h1>Checkout</h1>

      {errMsg && <div className="ord-error">{errMsg}</div>}

      <div className="chk-grid">
        <div style={{ display: "grid", gap: 18 }}>
          <div className="ord-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0 }}>1. Delivery Address</h3>
              <Link to="/profile" style={{ fontSize: 13 }}>
                + Manage Addresses
              </Link>
            </div>

            {addresses.length === 0 ? (
              <p style={{ color: "#dc2626", marginTop: 10 }}>
                You have no saved delivery addresses.{" "}
                <Link to="/profile">Add one in your Profile first.</Link>
              </p>
            ) : (
              <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
                {addresses.map((addr) => (
                  <label
                    key={addr._id}
                    className={`chk-option-card ${
                      selectedAddressId === addr._id ? "selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === addr._id}
                      onChange={() => setSelectedAddressId(addr._id)}
                    />
                    <div>
                      <strong>
                        [{addr.label}] {addr.recipientName} · {addr.phone}
                      </strong>
                      <div style={{ fontSize: 13, color: "#475569" }}>
                        {addr.street}, {addr.city}
                        {addr.province ? `, ${addr.province}` : ""}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

         
          <div className="ord-card">
            <h3 style={{ marginTop: 0 }}>2. Delivery Company</h3>
            {deliveries.length === 0 ? (
              <p style={{ color: "#dc2626" }}>
                No active delivery companies available.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {deliveries.map((del) => (
                  <label
                    key={del._id}
                    className={`chk-option-card ${
                      selectedDeliveryId === del._id ? "selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      checked={selectedDeliveryId === del._id}
                      onChange={() => setSelectedDeliveryId(del._id)}
                    />
                    <div style={{ flex: 1 }}>
                      <strong>{del.name}</strong>
                      {del.estimatedDays && (
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                          Est. {del.estimatedDays}
                        </div>
                      )}
                    </div>
                    <strong>${Number(del.fee).toFixed(2)}</strong>
                  </label>
                ))}
              </div>
            )}
          </div>

    
          <div className="ord-card">
            <h3 style={{ marginTop: 0 }}>3. Payment Method</h3>
            <div style={{ display: "grid", gap: 10 }}>
              <label
                className={`chk-option-card ${
                  paymentMethod === "ABA_KHQR" ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "ABA_KHQR"}
                  onChange={() => setPaymentMethod("ABA_KHQR")}
                />
                <div>
                  <strong>ABA PayWay KHQR</strong>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    Scan KHQR instantly with ABA Mobile or any Bakong app
                  </div>
                </div>
              </label>

              <label
                className={`chk-option-card ${
                  paymentMethod === "COD" ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                />
                <div>
                  <strong>Cash on Delivery (COD)</strong>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    Pay in cash when the courier delivers your parcel
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="ord-card" style={{ alignSelf: "start" }}>
          <h3 style={{ marginTop: 0 }}>Order Summary</h3>
          <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
            {items.map((item) => (
              <div
                key={item.variantId}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                }}
              >
                <span>
                  {item.name} × {item.quantity}
                </span>
                <strong>${Number(item.subtotal).toFixed(2)}</strong>
              </div>
            ))}
          </div>

          <hr style={{ border: "none", borderTop: "1px solid #e2e8f0" }} />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              margin: "8px 0",
            }}
          >
            <span>Items Subtotal</span>
            <span>${itemsSubtotal.toFixed(2)}</span>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              margin: "8px 0",
            }}
          >
            <span>Delivery Fee</span>
            <span>${deliveryFee.toFixed(2)}</span>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 18,
              fontWeight: 800,
              marginTop: 12,
            }}
          >
            <span>Total</span>
            <span>${grandTotal}</span>
          </div>

          <button
            type="button"
            className="btn-ord-primary"
            style={{ width: "100%", marginTop: 16, padding: "12px 16px" }}
            disabled={
              placeOrderMut.isPending ||
              !selectedAddressId ||
              !selectedDeliveryId
            }
            onClick={() => placeOrderMut.mutate()}
          >
            {placeOrderMut.isPending
              ? "Placing Order…"
              : paymentMethod === "ABA_KHQR"
              ? "Place Order & Scan ABA KHQR"
              : "Place Order (Cash on Delivery)"}
          </button>
        </div>
      </div>

      <PayWayModal
        paywayData={paywayData}
        onSuccess={() => {
          setPaywayData(null);
          qc.invalidateQueries({ queryKey: ["my-orders"] });
          navigate("/orders");
        }}
        onClose={() => {
          setPaywayData(null);
          navigate("/orders");
        }}
      />
    </div>
  );
}