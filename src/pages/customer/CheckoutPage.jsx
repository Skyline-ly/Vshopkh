
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { getMyCart } from "../../api/cart";
import {
  createOrderFromCart,
  generateKhqrPayment,
} from "../../api/order";
import BakongKhqrModal from "../../components/BakongKhqrModal";
import api from "../../api/axios";


export default function CheckoutPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [selectedDeliveryId, setSelectedDeliveryId] = useState("");
  const [note, setNote] = useState("");
  const [qrOrderData, setQrOrderData] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  // Fetch cart
  const {
    data: cartRes,
    isLoading: cartLoading,
  } = useQuery({
    queryKey: ["cart"],
    queryFn: getMyCart,
  });

  // Fetch user profile
  const {
    data: profileRes,
    isLoading: profLoading,
  } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.get("/user/me").then((r) => r.data),
  });

  // Fetch delivery companies
  const {
    data: delivRes,
    isLoading: delivLoading,
  } = useQuery({
    queryKey: ["public-deliveries"],
    queryFn: () => api.get("/delivery/public").then((r) => r.data),
  });

  // Extract data
  const cart = cartRes?.data;
  const items = cart?.items || [];
  const addresses = profileRes?.data?.addresses || [];
  const deliveries = delivRes?.data || [];

  // Set default address
  useEffect(() => {
    if (!selectedAddressId && addresses.length > 0) {
      const defaultAddress =
        addresses.find((address) => address.isDefault) ||
        addresses[0];

      setSelectedAddressId(defaultAddress._id);
    }
  }, [addresses, selectedAddressId]);

  // Set default delivery company
  useEffect(() => {
    if (!selectedDeliveryId && deliveries.length > 0) {
      setSelectedDeliveryId(deliveries[0]._id);
    }
  }, [deliveries, selectedDeliveryId]);

  // Place order mutation
  const placeOrderMut = useMutation({
    mutationFn: () =>
      createOrderFromCart({
        addressId: selectedAddressId,
        deliveryCompanyId: selectedDeliveryId,
        note,
      }),

    onSuccess: async (res) => {
      setErrMsg("");

      const orderId = res?.data?.orderId;

      if (!orderId) {
        setErrMsg("Order created, but order ID was not returned.");
        return;
      }

      try {
        const qrRes = await generateKhqrPayment(orderId);

        setQrOrderData(qrRes.data);
      } catch (e) {
        setErrMsg(
          e.response?.data?.message ||
            "Order created, but failed to generate Bakong KHQR."
        );

        navigate("/orders");
      }
    },

    onError: (e) => {
      setErrMsg(
        e.response?.data?.message || "Failed to place order"
      );
    },
  });

  // Loading state
  if (cartLoading || profLoading || delivLoading) {
    return (
      <div className="ord-page">
        Loading checkout…
      </div>
    );
  }

  // Empty cart
  if (items.length === 0 && !qrOrderData) {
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

  // Calculate order total
  const chosenDelivery = deliveries.find(
    (delivery) => delivery._id === selectedDeliveryId
  );

  const itemsSubtotal = Number(cart?.totalPrice || 0);
  const deliveryFee = Number(chosenDelivery?.fee || 0);

  const grandTotal = (
    itemsSubtotal + deliveryFee
  ).toFixed(2);

  return (
    <div className="ord-page">
      {/* Header */}
      <div className="ord-header">
        <h1>Checkout</h1>

        <Link
          to="/cart"
          className="btn-ord-secondary"
          style={{ textDecoration: "none" }}
        >
          ← Back to Cart
        </Link>
      </div>

      {/* Error message */}
      {errMsg && (
        <div className="ord-error">
          {errMsg}
        </div>
      )}

      <div className="chk-grid">
        <div style={{ display: "grid", gap: 18 }}>

          {/* Delivery Address */}
          <div className="ord-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0 }}>
                1. Delivery Address
              </h3>

              <Link
                to="/profile"
                style={{ fontSize: 13 }}
              >
                + Manage Addresses
              </Link>
            </div>

            {addresses.length === 0 ? (
              <p
                style={{
                  color: "#dc2626",
                  marginTop: 10,
                }}
              >
                You have no saved delivery addresses.{" "}
                <Link to="/profile">
                  Add one in your Profile first.
                </Link>
              </p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gap: 10,
                  marginTop: 12,
                }}
              >
                {addresses.map((addr) => (
                  <label
                    key={addr._id}
                    className={`chk-option-card ${
                      selectedAddressId === addr._id
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={
                        selectedAddressId === addr._id
                      }
                      onChange={() =>
                        setSelectedAddressId(addr._id)
                      }
                    />

                    <div>
                      <strong>
                        [{addr.label}] {addr.recipientName} ·{" "}
                        {addr.phone}
                      </strong>

                      <div
                        style={{
                          fontSize: 13,
                          color: "#475569",
                        }}
                      >
                        {addr.street}, {addr.city}
                        {addr.province
                          ? `, ${addr.province}`
                          : ""}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Delivery Company */}
          <div className="ord-card">
            <h3 style={{ marginTop: 0 }}>
              2. Delivery Company
            </h3>

            {deliveries.length === 0 ? (
              <p style={{ color: "#dc2626" }}>
                No active delivery companies available.
              </p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gap: 10,
                }}
              >
                {deliveries.map((del) => (
                  <label
                    key={del._id}
                    className={`chk-option-card ${
                      selectedDeliveryId === del._id
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      checked={
                        selectedDeliveryId === del._id
                      }
                      onChange={() =>
                        setSelectedDeliveryId(del._id)
                      }
                    />

                    <div style={{ flex: 1 }}>
                      <strong>{del.name}</strong>

                      {del.estimatedDays && (
                        <div
                          style={{
                            fontSize: 12,
                            color: "#64748b",
                          }}
                        >
                          Est. {del.estimatedDays}
                        </div>
                      )}
                    </div>

                    <strong>
                      ${Number(del.fee).toFixed(2)}
                    </strong>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Payment and Delivery Note */}
          <div className="ord-card">
            <h3 style={{ marginTop: 0 }}>
              3. Online Payment &amp; Delivery Note
            </h3>

            <div
              className="chk-option-card selected"
              style={{ marginBottom: 14 }}
            >
              <input
                type="radio"
                checked
                readOnly
              />

              <div>
                <strong>
                  Bakong KHQR (Online Electronic Payment)
                </strong>

                <div
                  style={{
                    fontSize: 12,
                    color: "#64748b",
                  }}
                >
                  Scan KHQR with Bakong, ABA Mobile,
                  ACLEDA, or any KHQR banking app
                </div>
              </div>
            </div>

            <label
              style={{
                display: "grid",
                gap: 6,
                fontSize: 13,
              }}
            >
              <strong>Delivery Note (Optional)</strong>

              <textarea
                rows={2}
                placeholder="e.g. Call when arriving, leave at front gate…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                style={{
                  padding: "8px 10px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                }}
              />
            </label>
          </div>
        </div>

        {/* Order Summary */}
        <div
          className="ord-card"
          style={{ alignSelf: "start" }}
        >
          <h3 style={{ marginTop: 0 }}>
            Order Summary
          </h3>

          <div
            style={{
              display: "grid",
              gap: 8,
              marginBottom: 14,
            }}
          >
            {items.map((item) => (
              <div
                key={item._id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                }}
              >
                <span>
                  {item.name} × {item.quantity}
                </span>

                <strong>
                  ${Number(item.subtotal).toFixed(2)}
                </strong>
              </div>
            ))}
          </div>

          <hr
            style={{
              border: "none",
              borderTop: "1px solid #e2e8f0",
            }}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              margin: "8px 0",
            }}
          >
            <span>Items Subtotal</span>
            <span>
              ${itemsSubtotal.toFixed(2)}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              margin: "8px 0",
            }}
          >
            <span>Delivery Fee</span>
            <span>
              ${deliveryFee.toFixed(2)}
            </span>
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
            <span>${grandTotal} USD</span>
          </div>

          <button
            type="button"
            className="btn-ord-primary"
            style={{
              width: "100%",
              marginTop: 16,
              padding: "12px 16px",
            }}
            disabled={
              placeOrderMut.isPending ||
              !selectedAddressId ||
              !selectedDeliveryId
            }
            onClick={() => placeOrderMut.mutate()}
          >
            {placeOrderMut.isPending
              ? "Creating Order…"
              : "Place Order & Pay via KHQR"}
          </button>
        </div>
      </div>

      {/* Bakong KHQR Modal */}
      <BakongKhqrModal
        orderData={qrOrderData}
        onSuccess={() => {
          setQrOrderData(null);

          qc.invalidateQueries({
            queryKey: ["cart"],
          });

          qc.invalidateQueries({
            queryKey: ["my-orders"],
          });

          navigate("/orders");
        }}
        onClose={() => {
          setQrOrderData(null);
          navigate("/orders");
        }}
      />
    </div>
  );
}
