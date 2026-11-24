import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAdminOrders, adminCancelOrder } from "../../api/order";
import "../../styles/order.css"

const STATUS_TABS = [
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

export default function AdminOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [errMsg, setErrMsg] = useState("");
  const pageSize = 15;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders", statusFilter, page],
    queryFn: () =>
      getAdminOrders({
        page,
        limit: pageSize,
        ...(statusFilter ? { status: statusFilter } : {}),
      }),
  });

  const cancelMut = useMutation({
    mutationFn: (id) => adminCancelOrder(id, "Cancelled by Admin"),
    onSuccess: () => {
      setErrMsg("");
      setPage(1);
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to cancel order"),
  });

  const orders = data?.data || [];
  const total = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.pages ?? 1;
  const firstResult = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastResult = Math.min(page * pageSize, total);
  const firstVisiblePage = Math.min(
    Math.max(1, page - 2),
    Math.max(1, totalPages - 4)
  );
  const pageNumbers = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => firstVisiblePage + index
  );

  return (
    <div className="ord-page" style={{ color: "#f8fafc" }}>
      <div className="ord-header">
        <div>
          <h1 style={{ margin: 0 }}>Platform Orders</h1>
          <p className="ord-subtitle" style={{ color: "#94a3b8" }}>
            Monitor all customer–seller orders, courier pickups, and ABA KHQR / COD statuses
          </p>
        </div>
      </div>

      <div className="ord-tabs">
        {STATUS_TABS.map((st) => (
          <button
            key={st || "all"}
            type="button"
            className={`ord-tab ${statusFilter === st ? "active" : ""}`}
            onClick={() => {
              setStatusFilter(st);
              setPage(1);
            }}
          >
            {st || "All Orders"}
          </button>
        ))}
      </div>

      {errMsg && <div className="ord-error">{errMsg}</div>}

      {isLoading ? (
        <p>Loading orders…</p>
      ) : total === 0 ? (
        <div className="ord-empty" style={{ color: "#0f172a" }}>
          <h3>No orders found</h3>
        </div>
      ) : (
        <div className="ord-list">
          {orders.map((ord) => (
            <div key={ord._id} className="ord-card" style={{ color: "#0f172a" }}>
              <div className="ord-card-top">
                <div>
                  <strong>{ord.orderNumber}</strong> · Customer:{" "}
                  <span>{ord.customer?.username}</span> · Seller:{" "}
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
                        <span style={{ color: "#64748b" }}>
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
                </div>

                <div className="ord-total-box">
                  <div className="ord-total">
                    Total: ${Number(ord.totalAmount).toFixed(2)}
                  </div>

                  {!["Completed", "Cancelled"].includes(ord.status) && (
                    <button
                      type="button"
                      className="btn-ord-cancel"
                      style={{ marginTop: 8 }}
                      disabled={cancelMut.isPending}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Admin override: Cancel this order and restore stock?"
                          )
                        ) {
                          cancelMut.mutate(ord._id);
                        }
                      }}
                    >
                      Admin Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {!isLoading && total > 0 && (
        <footer className="ord-pagination">
          <span>
            Showing {firstResult}–{lastResult} of {total} results
          </span>
          <nav aria-label="Order pages">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              ‹ Prev
            </button>
            {pageNumbers.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                aria-current={pageNumber === page ? "page" : undefined}
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next ›
            </button>
          </nav>
        </footer>
      )}
    </div>
  );
}
