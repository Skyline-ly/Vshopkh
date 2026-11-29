import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getMyOrders,
  cancelMyOrder,
  generateKhqrPayment,
} from "../../api/order";
import BakongKhqrModal from "../../components/BakongKhqrModal";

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
        <div>
          <h1>My Orders</h1>
          <p className="ord-subtitle">
            Complete online KHQR payments, track delivery status, or cancel before seller confirms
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
              ord.payment?.status !== "paid" &&
              ord.payment?.status !== "refund_pending" &&
              ord.payment?.status !== "refunded" &&
              ord.status !== "Cancelled";

            return (
              <div key={ord._id} className="ord-card">
                <div className="ord-card-top">
                  <div>
                    <strong>{ord.orderNo}</strong> · Shop:{" "}
                    <span>{ord.seller?.username || "Seller"}</span>
                    <div className="ord-date">
                      {new Date(ord.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <div className="ord-badges">
                    <span className="ord-badge">{ord.status}</span>
                    <span
                      className={`ord-pay-badge ${
                        ord.payment?.status === "paid" ? "paid" : "unpaid"
                      }`}
                    >
                      KHQR ({ord.payment?.status})
                    </span>
                  </div>
                </div>

                <div className="ord-items">
                  {ord.items.map((item, idx) => (
                    <div key={idx} className="ord-item-row">
                      <div>
                        <strong>{item.name}</strong>
                        {item.combinationKey && (
                          <span style={{ color: "#64748b", fontSize: 12 }}>
                            {" "}
                            ({item.combinationKey})
                          </span>
                        )}{" "}
                        × {item.quantity}
                      </div>
                      <span>${Number(item.total).toFixed(2)}</span>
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
                      {ord.shippingAddress?.street}, {ord.shippingAddress?.city}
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
                        >
                          View Delivery Photo
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="ord-total-box">
                    <div className="ord-total">
                      Total: ${Number(ord.totalAmount).toFixed(2)}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        flexWrap: "wrap",
                        marginTop: 8,
                      }}
                    >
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
                          style={{ textDecoration: "none" }}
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
