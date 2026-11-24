import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getSellerOrders, updateOrderStatus } from "../../api/order";
import OrderReceiptModal from "../../components/OrderReceiptModal";


const NEXT_STEP = {
  Pending: { label: "Accept Order", next: "Confirmed" },
  Paid: { label: "Accept Order", next: "Confirmed" },
  Confirmed: { label: "Start Processing & Print Slip", next: "Processing" },
  Processing: { label: "Mark Ready for Pickup", next: "Ready for Pickup" },
  "Ready for Pickup": { label: "Mark Picked Up", next: "Picked Up" },
  "Picked Up": { label: "Mark Completed", next: "Completed" },
};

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

export default function SellerOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [trackingInputs, setTrackingInputs] = useState({});
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["seller-orders", statusFilter],
    queryFn: () =>
      getSellerOrders(statusFilter ? { status: statusFilter } : {}),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, payload }) => updateOrderStatus(id, payload),
    onSuccess: (res) => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["seller-orders"] });
      if (res?.data?.status === "Processing") {
        setReceiptOrder(res.data);
      }
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to update order"),
  });

  const orders = data?.data || [];

  return (
    <div className="ord-page" style={{ color: "#f8fafc" }}>
      <div className="ord-header">
        <div>
          <h1 style={{ margin: 0 }}>Shop Orders</h1>
          <p className="ord-subtitle" style={{ color: "#94a3b8" }}>
            Accept orders, print packing receipts, enter tracking numbers, and complete deliveries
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
        <p>Loading shop orders…</p>
      ) : orders.length === 0 ? (
        <div className="ord-empty" style={{ color: "#0f172a" }}>
          <h3>No shop orders found</h3>
        </div>
      ) : (
        <div className="ord-list">
          {orders.map((ord) => {
            const action = NEXT_STEP[ord.status];
            const canCancel = !["Picked Up", "Completed", "Cancelled"].includes(
              ord.status
            );

            return (
              <div key={ord._id} className="ord-card" style={{ color: "#0f172a" }}>
                <div className="ord-card-top">
                  <div>
                    <strong>{ord.orderNumber}</strong> · Buyer:{" "}
                    <span>{ord.customer?.username}</span> ({ord.customer?.email})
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
                      <strong>Deliver to:</strong>{" "}
                      {ord.shippingAddress?.recipientName} (
                      {ord.shippingAddress?.phone}) —{" "}
                      {ord.shippingAddress?.street}, {ord.shippingAddress?.city}
                    </div>

                    {ord.status === "Processing" && (
                      <div style={{ marginTop: 8 }}>
                        <input
                          placeholder="Enter courier tracking code..."
                          value={trackingInputs[ord._id] || ""}
                          onChange={(e) =>
                            setTrackingInputs((prev) => ({
                              ...prev,
                              [ord._id]: e.target.value,
                            }))
                          }
                          style={{
                            padding: "6px 10px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            width: 240,
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="ord-total-box">
                    <div className="ord-total">
                      Total: ${Number(ord.totalAmount).toFixed(2)}
                    </div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                      {action && (
                        <button
                          type="button"
                          className="btn-ord-primary"
                          disabled={statusMut.isPending}
                          onClick={() =>
                            statusMut.mutate({
                              id: ord._id,
                              payload: {
                                status: action.next,
                                trackingCode: trackingInputs[ord._id] || "",
                              },
                            })
                          }
                        >
                          {action.label}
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
                          disabled={statusMut.isPending}
                          onClick={() => {
                            if (window.confirm("Cancel this order?")) {
                              statusMut.mutate({
                                id: ord._id,
                                payload: {
                                  status: "Cancelled",
                                  reason: "Cancelled by seller",
                                },
                              });
                            }
                          }}
                        >
                          Cancel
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

      <OrderReceiptModal
        order={receiptOrder}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}