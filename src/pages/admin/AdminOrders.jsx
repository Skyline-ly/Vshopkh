import { Fragment, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAdminOrders, adminCancelOrder } from "../../api/order";
import AdminSelect from "../../components/AdminSelect";
import DateRangeFilter from "../../components/DateRangeFilter";
import LoadingSpinner from "../../components/LoadingSpinner";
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
  const [searchTerm, setSearchTerm] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 20;
  const [expandedOrderId, setExpandedOrderId] = useState(null);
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
  const filteredOrders = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return sortedOrders.filter((order) => {
      const matchesOrderNumber =
        !query ||
        String(order.orderNo || "")
          .toLowerCase()
          .includes(query);
      const matchesPayment =
        !paymentFilter || order.payment?.status === paymentFilter;
      return matchesOrderNumber && matchesPayment;
    });
  }, [paymentFilter, searchTerm, sortedOrders]);
  const pageCount = Math.max(1, Math.ceil(filteredOrders.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const visibleOrders = filteredOrders.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );
  const pageNumbers = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) =>
      Math.max(1, Math.min(currentPage - 2, pageCount - 4)) + index
  );

  return (
    <div className="ord-page admin-orders-page">
      <div className="ord-header">
        <div>
          <h1>Platform Orders</h1>
          <p className="ord-subtitle">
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
      </div>

      <div className="admin-orders-table-toolbar">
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
        <AdminSelect
          ariaLabel="Filter by payment status"
          fullWidth
          value={paymentFilter}
          wrapperClassName="admin-orders-payment-filter"
          onChange={(value) => {
            setPaymentFilter(value);
            setPage(1);
          }}
          options={[
            { value: "", label: "All payments" },
            { value: "pending", label: "Pending" },
            { value: "paid", label: "Paid" },
            { value: "refund_pending", label: "Refund pending" },
            { value: "refunded", label: "Refunded" },
            { value: "expired", label: "Expired" },
          ]}
        />
        <label className="admin-orders-search">
          <span className="sr-only">Search by order number</span>
          <input
            type="search"
            value={searchTerm}
            placeholder="Search by order number"
            onChange={(event) => {
              setSearchTerm(event.target.value);
              setPage(1);
            }}
          />
        </label>
      </div>

      {errMsg && <div className="ord-error">{errMsg}</div>}

      {isLoading ? (
        <LoadingSpinner label="Loading orders" />
      ) : filteredOrders.length === 0 ? (
        <div className="ord-empty">
          <h3>{searchTerm ? "No matching orders" : "No orders found"}</h3>
        </div>
      ) : (
        <div className="admin-orders-results">
          <div className="admin-orders-table-wrap">
            <table className="admin-orders-table">
              <thead>
                <tr>
                  <th scope="col">Order ID</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Seller</th>
                  <th scope="col">Items</th>
                  <th scope="col">Status</th>
                  <th scope="col">Payment</th>
                  <th scope="col">Total Price</th>
                  <th scope="col">Creation Date</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((ord) => {
                  const isExpanded = expandedOrderId === ord._id;
                  const statusTone = ["Completed", "Picked Up", "Paid"].includes(
                    ord.status
                  )
                    ? "is-success"
                    : [
                          "Confirmed",
                          "Processing",
                          "Ready for Pickup",
                        ].includes(ord.status)
                      ? "is-info"
                      : ord.status === "Cancelled"
                        ? "is-cancelled"
                        : "";
                  const items = ord.items || [];
                  const detailId = `admin-order-details-${ord._id}`;

                  return (
                    <Fragment key={ord._id}>
                      <tr key={ord._id}>
                        <td className="admin-orders-id">{ord.orderNo}</td>
                        <td>{ord.user?.username || "—"}</td>
                        <td>{ord.seller?.username || "—"}</td>
                        <td>{items.length}</td>
                        <td>
                          <span
                            className={`admin-orders-status ${statusTone}`}
                          >
                            {ord.status}
                          </span>
                        </td>
                        <td>
                          <span className="admin-orders-payment">
                            {ord.payment?.method || "KHQR"}
                          </span>
                          <span
                            className={`admin-orders-payment-state ${
                              ord.payment?.status === "paid" ? "is-paid" : ""
                            }`}
                          >
                            {ord.payment?.status || "unpaid"}
                          </span>
                        </td>
                        <td className="admin-orders-total">
                          ${Number(ord.totalAmount).toFixed(2)}
                        </td>
                        <td>{new Date(ord.createdAt).toLocaleString()}</td>
                        <td>
                          <div className="admin-orders-actions">
                            <button
                              type="button"
                              className="admin-orders-details-button"
                              aria-expanded={isExpanded}
                              aria-controls={detailId}
                              onClick={() =>
                                setExpandedOrderId(
                                  isExpanded ? null : ord._id
                                )
                              }
                            >
                              {isExpanded ? "Hide" : "Details"}
                            </button>
                            {!["Completed", "Cancelled"].includes(
                              ord.status
                            ) && (
                              <button
                                type="button"
                                className="admin-orders-cancel-button"
                                disabled={cancelMut.isPending}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      "Admin override: Cancel this order?"
                                    )
                                  ) {
                                    cancelMut.mutate(ord._id);
                                  }
                                }}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr
                          key={`${ord._id}-details`}
                          className="admin-orders-details-row"
                        >
                          <td id={detailId} colSpan={9}>
                            <div className="admin-orders-details">
                              <div>
                                <h3>Order items</h3>
                                {items.length ? (
                                  <ul>
                                    {items.map((item, index) => (
                                      <li key={`${item.name}-${index}`}>
                                        <span>
                                          {item.name} × {item.quantity}
                                        </span>
                                        <strong>
                                          ${Number(item.total).toFixed(2)}
                                        </strong>
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p>No item details available.</p>
                                )}
                              </div>
                              <div>
                                <h3>Delivery</h3>
                                <p>
                                  <strong>Courier:</strong>{" "}
                                  {ord.deliveryCompany?.name || "—"} · Shipping
                                  fee: ${Number(ord.shippingFee || 0).toFixed(2)}
                                </p>
                                <p>
                                  <strong>Tracking:</strong>{" "}
                                  {ord.trackingCode || "—"}
                                </p>
                                <p>
                                  <strong>Address:</strong>{" "}
                                  {ord.shippingAddress?.recipientName || "—"}
                                  {ord.shippingAddress?.phone
                                    ? ` (${ord.shippingAddress.phone})`
                                    : ""}
                                  {ord.shippingAddress?.street
                                    ? ` — ${ord.shippingAddress.street}`
                                    : ""}
                                  {ord.shippingAddress?.province
                                    ? `, ${ord.shippingAddress.province}`
                                    : ""}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <footer className="admin-orders-pagination">
            <div className="admin-orders-page-buttons">
              <button
                type="button"
                aria-label="Previous page"
                disabled={currentPage <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                ‹
              </button>
              {pageNumbers.map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  aria-label={`Page ${pageNumber}`}
                  aria-current={pageNumber === currentPage ? "page" : undefined}
                  onClick={() => setPage(pageNumber)}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                aria-label="Next page"
                disabled={currentPage >= pageCount}
                onClick={() => setPage((current) => current + 1)}
              >
                ›
              </button>
            </div>
          </footer>
        </div>
      )}
    </div>
  );
}