import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getAllPaymentsAdmin,
  markCustomerRefunded,
  markSellerPaid,
} from "../../api/order";



export default function AdminPayments() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [errMsg, setErrMsg] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-payments", statusFilter],
    queryFn: () =>
      getAllPaymentsAdmin(statusFilter ? { status: statusFilter } : {}),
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

  const payments = data?.data || [];
  const pageCount = Math.max(1, Math.ceil(payments.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const visiblePayments = payments.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );
  const firstResult =
    payments.length === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const lastResult = Math.min(currentPage * perPage, payments.length);

  return (
    <div
      className="ord-page admin-payments-page"
      style={{ color: "#f8fafc" }}
    >
      <div className="ord-header">
        <div>
          <h1 style={{ margin: 0 }}>Online Payments &amp; Escrow Payouts</h1>
          <p className="ord-subtitle" style={{ color: "#94a3b8" }}>
            Verify Bakong KHQR transactions, review delivery proof to pay sellers, and process customer refunds
          </p>
        </div>
      </div>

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

      {errMsg && <div className="ord-error">{errMsg}</div>}

      {isLoading ? (
        <p>Loading payments…</p>
      ) : payments.length === 0 ? (
        <div className="ord-empty" style={{ color: "#0f172a" }}>
          <h3>No payment records found</h3>
        </div>
      ) : (
        <div className="ord-list">
          {visiblePayments.map((ord) => {
            const bank = ord.seller?.sellerBankInfo;
            return (
              <div
                key={ord._id}
                className="ord-card"
                style={{ color: "#0f172a" }}
              >
                <div className="ord-card-top">
                  <div>
                    <strong>{ord.orderNo}</strong> · Order Status:{" "}
                    <strong>{ord.status}</strong>
                    <div className="ord-date">
                      Buyer: {ord.user?.username} ({ord.user?.email}) · Shop:{" "}
                      {ord.seller?.username}
                    </div>
                  </div>

                  <div className="ord-badges">
                    <span
                      className={`ord-pay-badge ${
                        ord.payment?.status === "paid" ? "paid" : "unpaid"
                      }`}
                    >
                      Payment: {ord.payment?.status}
                    </span>
                    <span
                      className={`ord-pay-badge ${
                        ord.payoutStatus === "paid" ? "paid" : "unpaid"
                      }`}
                    >
                      Seller Payout: {ord.payoutStatus?.replace("_", " ")}
                    </span>
                  </div>
                </div>

                <div className="ord-card-bottom">
                  <div className="ord-ship-info">
                    <div>
                      <strong>Bakong Hash:</strong>{" "}
                      {ord.payment?.transactionId || "—"}
                      {ord.payment?.payerAccount &&
                        ` · Customer Bank/Bakong: ${ord.payment.payerAccount}`}
                    </div>

                    <div>
                      <strong>Seller Bank Account:</strong>{" "}
                      {bank?.accountNumber
                        ? `${bank.bankName} — ${bank.accountNumber} (${bank.accountName})`
                        : "Not provided"}
                    </div>

                    {ord.deliveryProof?.url && (
                      <div>
                        <strong>Delivery Proof:</strong>{" "}
                        <a
                          href={ord.deliveryProof.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View Delivery Proof Photo
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="ord-total-box">
                    <div className="ord-total">
                      ${Number(ord.totalAmount).toFixed(2)} USD
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        marginTop: 8,
                        justifyContent: "flex-end",
                      }}
                    >
                      {ord.payment?.status === "refund_pending" && (
                        <button
                          type="button"
                          className="btn-ord-cancel"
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

                      {ord.status === "Completed" &&
                        ord.payoutStatus === "ready_for_payout" && (
                          <button
                            type="button"
                            className="btn-ord-primary"
                            disabled={payoutMut.isPending}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Confirm you transferred $${Number(
                                    ord.totalAmount
                                  ).toFixed(2)} to seller ${
                                    bank?.accountName || ord.seller?.username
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
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isLoading && payments.length > 0 && (
        <footer className="aa-shops-pagination order-list-pagination">
          <div className="order-list-page-info">
            <span>
              Showing {firstResult}–{lastResult} of {payments.length} results
            </span>
            <label>
              Rows per page
              <select
                value={perPage}
                onChange={(event) => {
                  setPerPage(Number(event.target.value));
                  setPage(1);
                }}
              >
                {[10, 15, 25, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>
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
