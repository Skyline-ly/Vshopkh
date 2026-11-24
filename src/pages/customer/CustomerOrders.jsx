import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getMyOrders,
  cancelMyOrder,
  createPayWayPayment,
} from "../../api/order";
import PayWayModal from "../../components/PayWayModal";
import OrderReceiptModal from "../../components/OrderReceiptModal";
import "../../styles/order.css"


const TABS = [
  "",
  "Pending",
  "Paid",
  "Confirmed",
  "Processing",
  "Ready for Pickup",
  "Picked Up",
  "Completed",
  "Cancelled",
];

export default function CustomerOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [paywayData, setPaywayData] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["my-orders", statusFilter],
    queryFn: () => getMyOrders(statusFilter ? { status: statusFilter } : {}),
  });

  const cancelMut = useMutation({
    mutationFn: (id) => cancelMyOrder(id, "Cancelled by customer"),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["my-orders"] });
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to cancel order"),
  });

  const handlePayNow = async (orderId) => {
    try {
      setErrMsg("");
      const res = await createPayWayPayment(orderId);
      setPaywayData(res);
    } catch (e) {
      setErrMsg(e.response?.data?.message || "Failed to load ABA KHQR");
    }
  };

  const orders = data?.data || [];

  return (
    <div className="ord-page">
      <div className="ord-header">
        <div>
          <h1>My Orders</h1>
          <p className="ord-subtitle">
            Track your deliveries, scan unpaid ABA KHQR codes, or cancel before seller accepts
          </p>
        </div>
      </div>

      <div className="ord-tabs">
        {TABS.map((st) => (
          <button
            key={st || "all"}
            type="button"
            className={`ord-tab ${statusFilter === st ? "active" : ""}`}
            onClick={() => setStatusFilter(st)}
          >
            {st || "All"}
          </button>
        ))}
      </div>

      {errMsg && <div className="ord-error">{errMsg}</div>}

      {isLoading ? (
        <p>Loading orders…</p>
      ) : orders.length === 0 ? (
        <div className="ord-empty">
          <h3>No orders found</h3>
          <Link to="/shop" className="btn-ord-primary">
            Browse Shop
          </Link>
        </div>
      ) : (
        <div className="ord-list">
          {orders.map((ord) => {
            const canCancel = ["Pending", "Paid"].includes(ord.status);
            const canPayQr =
              ord.paymentMethod === "ABA_KHQR" &&
              ord.paymentStatus === "unpaid" &&
              ord.status !== "Cancelled";

            return (
              <div key={ord._id} className="ord-card">
                <div className="ord-card-top">
                  <div>
                    <strong>{ord.orderNumber}</strong> · Shop:{" "}
                    <span>{ord.seller?.username}</span>
                    <div className="ord-date">
                      {new Date(ord.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <div className="ord-badges">
                    <span className="ord-badge">{ord.status}</span>
                    <span className={`ord-pay-badge ${ord.paymentStatus}`}>
                      {ord.paymentMethod} ({ord.paymentStatus})
                    </span>
                  </div>
                </div>

                <div className="ord-items">
                  {ord.items.map((item) => (
                    <div key={item._id} className="ord-item-row">
                      <div>
                        <strong>{item.name}</strong>
                        {item.variantLabel && (
                          <span style={{ color: "#64748b", fontSize: 12 }}>
                            {" "}
                            ({item.variantLabel})
                          </span>
                        )}{" "}
                        × {item.quantity}
                      </div>
                      <span>${Number(item.subtotal).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="ord-card-bottom">
                  <div className="ord-ship-info">
                    <div>
                      <strong>Courier:</strong> {ord.deliveryCompany} ($
                      {Number(ord.deliveryFee).toFixed(2)})
                      {ord.trackingCode && ` · Tracking: ${ord.trackingCode}`}
                    </div>
                    <div>
                      <strong>Address:</strong>{" "}
                      {ord.shippingAddress?.recipientName} (
                      {ord.shippingAddress?.phone}) —{" "}
                      {ord.shippingAddress?.street}, {ord.shippingAddress?.city}
                    </div>
                  </div>

                  <div className="ord-total-box">
                    <div className="ord-total">
                      Total: ${Number(ord.totalAmount).toFixed(2)}
                    </div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                      {canPayQr && (
                        <button
                          type="button"
                          className="btn-ord-primary"
                          onClick={() => handlePayNow(ord._id)}
                        >
                          Pay ABA KHQR
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn-ord-secondary"
                        onClick={() => setReceiptOrder(ord)}
                      >
                        Receipt
                      </button>

                      {canCancel && (
                        <button
                          type="button"
                          className="btn-ord-cancel"
                          disabled={cancelMut.isPending}
                          onClick={() => {
                            if (window.confirm("Cancel this order?")) {
                              cancelMut.mutate(ord._id);
                            }
                          }}
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PayWayModal
        paywayData={paywayData}
        onSuccess={() => {
          setPaywayData(null);
          qc.invalidateQueries({ queryKey: ["my-orders"] });
        }}
        onClose={() => setPaywayData(null)}
      />

      <OrderReceiptModal
        order={receiptOrder}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}