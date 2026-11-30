import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAdminOrders, adminCancelOrder }from "../../api/order";
import DateRangeFilter from "../../components/DateRangeFilter";
import { sortByDate } from "../../utils/sortByDate";

const EMPTY_ORDERS = [];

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

export default function AdminOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 15;
  const [errMsg, setErrMsg] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders", statusFilter, startDate, endDate],
    queryFn: () =>
      getAdminOrders({
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }),
  });

  const cancelMut = useMutation({
    mutationFn: (orderId) => adminCancelOrder(orderId),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to cancel order"),
  });

  const orders = data?.data || EMPTY_ORDERS;
  const sortedOrders = useMemo(
    () => sortByDate(orders, (order) => order.createdAt),
    [orders]
  );
  const pageCount = Math.max(1, Math.ceil(sortedOrders.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const visibleOrders = sortedOrders.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );
  return (
    <div className="ord-page admin-orders-page" style={{ color: "#f8fafc" }}>
      <div className="ord-header">
        <div>
          <h1 style={{ margin: 0 }}>Platform Orders</h1>
          <p className="ord-subtitle" style={{ color: "#94a3b8" }}>
            Monitor all customer–seller orders, deliveries, and payment statuses
          </p>
        </div>
      </div>

      <div className="ord-filter-toolbar">
        <div className="ord-tabs">
          {TABS.map((st) => (
            <button
              key={st || "all"}
              type="button"
              className={`ord-tab ${statusFilter === st ? "active" : ""}`}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
            >
              {st || "All"}
            </button>
          ))}
        </div>
        <DateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={(value) => {
            setStartDate(value);
            setPage(1);
          }}
          onEndDateChange={(value) => {
            setEndDate(value);
            setPage(1);
          }}
        />
      </div>

      {errMsg && <div className="ord-error">{errMsg}</div>}

      {isLoading ? (
        <p>Loading orders…</p>
      ) : sortedOrders.length === 0 ? (
        <div className="ord-empty" style={{ color: "#0f172a" }}>
          <h3>No orders found</h3>
        </div>
      ) : (
        <div className="ord-list">
          {visibleOrders.map((ord) => (
            <div
              key={ord._id}
              className="ord-card"
              style={{ color: "#0f172a" }}
            >
              <div className="ord-card-top">
                <div>
                  <strong>{ord.orderNo}</strong> · Customer:{" "}
                  <span>{ord.user?.username}</span> · Seller:{" "}
                  <span>{ord.seller?.username}</span>
                  <div className="ord-date">
                    {new Date(ord.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="ord-badges">
                  <span
                    className={`ord-badge ${
                      ["Completed", "Picked Up", "Paid"].includes(ord.status)
                        ? "is-success"
                        : ["Confirmed", "Processing", "Ready for Pickup"].includes(ord.status)
                          ? "is-info"
                          : ord.status === "Cancelled"
                            ? "is-cancelled"
                            : ""
                    }`}
                  >
                    {ord.status}
                  </span>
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
                    <span>
                      <strong>{item.name}</strong> × {item.quantity}
                    </span>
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
                    {ord.shippingAddress?.street}
                    {ord.shippingAddress?.province
                      ? `, ${ord.shippingAddress.province}`
                      : ""}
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
                          window.confirm("Admin override: Cancel this order?")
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

      {!isLoading && sortedOrders.length > 0 && (
        <footer className="aa-shops-pagination order-list-pagination">
          <div>
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              ‹ Prev
            </button>
            <span>{currentPage}/{pageCount}</span>
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage >= pageCount}
              onClick={() => setPage((current) => current + 1)}
            >
              Next ›
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}