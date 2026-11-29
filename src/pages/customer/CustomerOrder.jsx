
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getMyOrders,
  cancelMyOrder,
  generateKhqrPayment,
} from "../../api/order";
import BakongKhqrModal from "../../components/BakongKhqrModal";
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

function formatVariantKey(key = "") {
  return key
    .split("|")
    .map((part) => {
      const segments = part.split(":");
      return segments.length > 1 ? segments[segments.length - 1] : part;
    })
    .filter(Boolean)
    .join(" · ");
}

function getStatusClass(status) {
  if (["Completed", "Picked Up", "Paid"].includes(status)) return "is-success";
  if (["Confirmed", "Processing", "Ready for Pickup"].includes(status))
    return "is-info";
  if (status === "Cancelled") return "is-cancelled";
  return "";
}

export default function CustomerOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [qrOrderData, setQrOrderData] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["my-orders", statusFilter],
    queryFn: () => getMyOrders(statusFilter ? { status: statusFilter } : {}),
  });

  const cancelMut = useMutation({
    mutationFn: (orderId) => cancelMyOrder(orderId),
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
      const res = await generateKhqrPayment(orderId);
      setQrOrderData(res.data);
    } catch (e) {
      setErrMsg(e.response?.data?.message || "Failed to generate KHQR");
    }
  };

  const orders = data?.data || [];

  return (
    <div className="ord-page">
      <div className="ord-header">
        <h1>My Orders</h1>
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
        <p className="ord-loading">Loading orders…</p>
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
            const isPaid = ord.payment?.status === "paid";
            const canPayQr =
              !isPaid &&
              ord.payment?.status !== "refund_pending" &&
              ord.payment?.status !== "refunded" &&
              ord.status !== "Cancelled";

            return (
              <div key={ord._id} className="ord-card">
                <div className="ord-card-top">
                  <div>
                    <div className="ord-meta-line">
                      <strong className="ord-order-no">{ord.orderNo}</strong>
                      <span className="ord-dot">•</span>
                      <span className="ord-shop-name">
                        Shop: <strong>{ord.seller?.username || "Seller"}</strong>
                      </span>
                    </div>
                    <div className="ord-date">
                      {new Date(ord.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <div className="ord-badges">
                    <span className={`ord-badge ${getStatusClass(ord.status)}`}>
                      {ord.status}
                    </span>
                    <span
                      className={`ord-pay-badge ${isPaid ? "paid" : "unpaid"}`}
                    >
                      {isPaid
                        ? "Payment successfully"
                        : `KHQR · ${ord.payment?.status || "unpaid"}`}
                    </span>
                  </div>
                </div>

                <div className="ord-items">
                  {ord.items.map((item, idx) => (
                    <div key={idx} className="ord-item-row">
                      <div>
                        <span className="ord-item-name">{item.name}</span>
                        <span className="ord-item-qty"> × {item.quantity}</span>
                        {item.combinationKey && (
                          <div className="ord-item-variant">
                            {formatVariantKey(item.combinationKey)}
                          </div>
                        )}
                      </div>
                      <span className="ord-item-price">
                        ${Number(item.total).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="ord-card-bottom">
                  <div className="ord-ship-info">
                    <div>
                      <strong>Courier:</strong> {ord.deliveryCompany?.name} ($
                      {Number(ord.shippingFee).toFixed(2)})
                      {ord.trackingCode && ` · Tracking: ${ord.trackingCode}`}
                    </div>
                    <div>
                      <strong>Address:</strong>{" "}
                      {ord.shippingAddress?.recipientName} (
                      {ord.shippingAddress?.phone}) —{" "}
                      {ord.shippingAddress?.street}
                      {ord.shippingAddress?.province
                        ? `, ${ord.shippingAddress.province}`
                        : ""}
                    </div>
                    {ord.note && (
                      <div>
                        <strong>Note:</strong> {ord.note}
                      </div>
                    )}
                    {ord.deliveryProof?.url && (
                      <div>
                        <strong>Delivery Proof:</strong>{" "}
                        <a
                          href={ord.deliveryProof.url}
                          target="_blank"
                          rel="noreferrer"
                          className="ord-proof-link"
                        >
                          View Delivery Photo
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="ord-total-box">
                    <div className="ord-total-label">Order Total</div>
                    <div className="ord-total">
                      ${Number(ord.totalAmount).toFixed(2)}
                    </div>

                    <div className="ord-actions">
                      {canPayQr && (
                        <button
                          type="button"
                          className="btn-ord-primary"
                          onClick={() => handlePayNow(ord._id)}
                        >
                          Pay KHQR
                        </button>
                      )}

                      {ord.seller?._id && (
                        <Link
                          to={`/chat?sellerId=${ord.seller._id}`}
                          className="btn-ord-secondary"
                        >
                          Chat Seller
                        </Link>
                      )}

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

      <BakongKhqrModal
        orderData={qrOrderData}
        onSuccess={() => {
          setQrOrderData(null);
          qc.invalidateQueries({ queryKey: ["my-orders"] });
        }}
        onClose={() => setQrOrderData(null)}
      />
    </div>
  );
}