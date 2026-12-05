import { Fragment, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getAllPaymentsAdmin,
  markCustomerRefunded,
  markSellerPaid,
} from "../../api/order";
import AdminSelect from "../../components/AdminSelect";
import DateRangeFilter from "../../components/DateRangeFilter";
import LoadingSpinner from "../../components/LoadingSpinner";
import { sortByDate } from "../../utils/sortByDate";


const EMPTY_PAYMENTS = [];

export default function AdminPayments() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [payoutFilter, setPayoutFilter] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 20;
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-payments", statusFilter, startDate, endDate],
    queryFn: () =>
      getAllPaymentsAdmin({
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }),
  });

  const refundMut = useMutation({
    mutationFn: (orderId) => markCustomerRefunded(orderId),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to update refund status"),
  });

  const payoutMut = useMutation({
    mutationFn: (orderId) => markSellerPaid(orderId),
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to update payout status"),
  });

  const payments = data?.data || EMPTY_PAYMENTS;
  const sortedPayments = useMemo(
    () =>
      sortByDate(
        payments,
        (payment) => payment.paidAt || payment.createdAt
      ),
    [payments]
  );
  const filteredPayments = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return sortedPayments.filter((payment) => {
      const matchesOrderNumber =
        !query ||
        String(payment.orderNo || "")
          .toLowerCase()
          .includes(query);
      const matchesPayout =
        !payoutFilter ||
        (payoutFilter === "pending"
          ? !payment.payoutStatus || payment.payoutStatus === "pending"
          : payment.payoutStatus === payoutFilter);
      return matchesOrderNumber && matchesPayout;
    });
  }, [payoutFilter, searchTerm, sortedPayments]);
  const pageCount = Math.max(1, Math.ceil(filteredPayments.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const visibleFilteredPayments = filteredPayments.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );
  const pageNumbers = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) =>
      Math.max(1, Math.min(currentPage - 2, pageCount - 4)) + index
  );

  return (
    <div className="ord-page admin-orders-page admin-payments-page">
      <div className="ord-header">
        <div>
          <h1>Online Payments &amp; Escrow Payouts</h1>
          <p className="ord-subtitle">
            Verify Bakong KHQR transactions, review delivery proof to pay sellers, and process customer refunds
          </p>
        </div>
      </div>

      <div className="ord-filter-toolbar">
        <div className="ord-tabs">
          {["", "pending", "paid", "refund_pending", "refunded", "expired"].map(
            (st) => (
              <button
                key={st || "all"}
                type="button"
                className={`ord-tab ${statusFilter === st ? "active" : ""}`}
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
              >
                {st ? st.replace("_", " ").toUpperCase() : "All Payments"}
              </button>
            )
          )}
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
          ariaLabel="Filter by seller payout status"
          fullWidth
          value={payoutFilter}
          wrapperClassName="admin-orders-payment-filter"
          onChange={(value) => {
            setPayoutFilter(value);
            setPage(1);
          }}
          options={[
            { value: "", label: "All payouts" },
            { value: "pending", label: "Pending" },
            { value: "ready_for_payout", label: "Ready for payout" },
            { value: "paid", label: "Paid" },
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
        <LoadingSpinner label="Loading payments" />
      ) : filteredPayments.length === 0 ? (
        <div className="ord-empty">
          <h3>
            {searchTerm || payoutFilter
              ? "No matching payment records"
              : "No payment records found"}
          </h3>
        </div>
      ) : (
        <div className="admin-orders-results">
          <div className="admin-orders-table-wrap">
            <table className="admin-orders-table admin-payments-table">
              <thead>
                <tr>
                  <th scope="col">Order ID</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Seller</th>
                  <th scope="col">Payment Status</th>
                  <th scope="col">Seller Payout</th>
                  <th scope="col">Total Price</th>
                  <th scope="col">Payment Date</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleFilteredPayments.map((ord) => {
                  const bank = ord.seller?.sellerBankInfo;
                  const paymentDate = ord.paidAt || ord.createdAt;
                  const isExpanded = expandedOrderId === ord._id;
                  const paymentStatus = ord.payment?.status || "pending";
                  const payoutStatus = ord.payoutStatus || "pending";
                  const paymentTone = ["paid", "refunded"].includes(
                    paymentStatus
                  )
                    ? "is-success"
                    : paymentStatus === "expired"
                      ? "is-cancelled"
                      : paymentStatus === "refund_pending"
                        ? "is-info"
                        : "";
                  const payoutTone =
                    payoutStatus === "paid"
                      ? "is-success"
                      : payoutStatus === "ready_for_payout"
                        ? "is-info"
                        : "";
                  const detailId = `admin-payment-details-${ord._id}`;

                  return (
                    <Fragment key={ord._id}>
                      <tr>
                        <td className="admin-orders-id">{ord.orderNo}</td>
                        <td>{ord.user?.username || "—"}</td>
                        <td>{ord.seller?.username || "—"}</td>
                        <td>
                          <span
                            className={`admin-orders-status ${paymentTone}`}
                          >
                            {paymentStatus.replaceAll("_", " ")}
                          </span>
                          <span className="admin-orders-payment">
                            {ord.payment?.method || "KHQR"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`admin-orders-status ${payoutTone}`}
                          >
                            {payoutStatus.replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="admin-orders-total">
                          ${Number(ord.totalAmount).toFixed(2)}
                        </td>
                        <td>{new Date(paymentDate).toLocaleString()}</td>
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
                            {paymentStatus === "refund_pending" && (
                              <button
                                type="button"
                                className="admin-orders-cancel-button"
                                disabled={refundMut.isPending}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Confirm you transferred $${Number(
                                        ord.totalAmount
                                      ).toFixed(2)} back to customer (${
                                        ord.payment?.payerAccount ||
                                        "customer account"
                                      })?`
                                    )
                                  ) {
                                    refundMut.mutate(ord._id);
                                  }
                                }}
                              >
                                Mark Customer Refunded
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="admin-orders-details-row">
                          <td id={detailId} colSpan={8}>
                            <div className="admin-orders-details">
                              <div>
                                <h3>Payment details</h3>
                                <p>
                                  <strong>Transaction hash:</strong>{" "}
                                  {ord.payment?.transactionId || "—"}
                                </p>
                                <p>
                                  <strong>Customer account:</strong>{" "}
                                  {ord.payment?.payerAccount || "—"}
                                </p>
                                <p>
                                  <strong>Order status:</strong>{" "}
                                  {ord.status || "—"}
                                </p>
                                <p>
                                  <strong>Buyer email:</strong>{" "}
                                  {ord.user?.email || "—"}
                                </p>
                              </div>
                              <div>
                                <h3>Seller payout details</h3>
                                <p>
                                  <strong>Bank:</strong>{" "}
                                  {bank?.bankName || "—"}
                                </p>
                                <p>
                                  <strong>Account:</strong>{" "}
                                  {bank?.accountNumber || "Not provided"}
                                </p>
                                <p>
                                  <strong>Account name:</strong>{" "}
                                  {bank?.accountName || "—"}
                                </p>
                                {ord.deliveryProof?.url && (
                                  <p>
                                    <strong>Delivery proof:</strong>{" "}
                                    <a
                                      href={ord.deliveryProof.url}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      View proof photo
                                    </a>
                                  </p>
                                )}
                                {ord.status === "Completed" &&
                                  payoutStatus === "ready_for_payout" && (
                                    <button
                                      type="button"
                                      className="admin-orders-payout-button"
                                      disabled={payoutMut.isPending}
                                      onClick={() => {
                                        if (
                                          window.confirm(
                                            `Confirm you transferred $${Number(
                                              ord.totalAmount
                                            ).toFixed(2)} to seller ${
                                              bank?.accountName ||
                                              ord.seller?.username
                                            }?`
                                          )
                                        ) {
                                          payoutMut.mutate(ord._id);
                                        }
                                      }}
                                    >
                                      Mark Seller Paid
                                    </button>
                                  )}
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
