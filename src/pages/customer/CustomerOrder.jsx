
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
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
                      <span className="ord-dot">•</span>
                      <time className="ord-date" dateTime={ord.createdAt}>
                        {new Date(ord.createdAt).toLocaleString()}
                      </time>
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
                      {item.image?.url ? (
                        <img
                          src={item.image.url}
                          alt={item.name}
                          className="ord-item-image"
                          loading="lazy"
                        />
                      ) : (
                        <div
                          className="ord-item-image-placeholder"
                          aria-hidden="true"
                        />
                      )}
                      <div className="ord-item-content">
                        <div className="ord-item-title-line">
                          {item.product ? (
                            <Link
                              to={`/products/${item.product?._id || item.product}`}
                              className="ord-item-name"
                            >
                              {item.name}
                            </Link>
                          ) : (
                            <span className="ord-item-name">{item.name}</span>
                          )}
                          <span className="ord-item-qty">× {item.quantity}</span>
                        </div>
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
                  {ord.note && (
                    <div className="ord-ship-info ord-note">
                      <div>
                        <strong>Note:</strong> {ord.note}
                      </div>
                    </div>
                  )}

                  <div className="ord-total-box">
                    <div className="ord-total-summary">
                      <span className="ord-total-label">Order Total</span>
                      <span className="ord-total">
                        ${Number(ord.totalAmount).toFixed(2)}
                      </span>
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
                          <MessageCircle size={17} aria-hidden="true" />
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
        key={qrOrderData?.orderId || "orders-khqr"}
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