import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAdminPayments } from "../../api/order";


export default function AdminPayments() {
  const [statusFilter, setStatusFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-payments", statusFilter, methodFilter, page],
    queryFn: () =>
      getAdminPayments({
        page,
        limit: pageSize,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(methodFilter ? { method: methodFilter } : {}),
      }),
  });

  const payments = data?.data || [];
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
          <h1 style={{ margin: 0 }}>Platform Payments</h1>
          <p className="ord-subtitle" style={{ color: "#94a3b8" }}>
            Audit all ABA PayWay KHQR transactions and Cash on Delivery (COD) settlements
          </p>
        </div>

        <select
          value={methodFilter}
          onChange={(e) => {
            setMethodFilter(e.target.value);
            setPage(1);
          }}
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid #475569",
            background: "#1e293b",
            color: "#f8fafc",
            fontWeight: 600,
          }}
        >
          <option value="">All Methods (ABA KHQR &amp; COD)</option>
          <option value="ABA_KHQR">ABA PayWay KHQR</option>
          <option value="COD">Cash on Delivery (COD)</option>
        </select>
      </div>

      <div className="ord-tabs">
        {["", "unpaid", "paid", "failed", "cancelled", "refunded"].map((st) => (
          <button
            key={st || "all"}
            type="button"
            className={`ord-tab ${statusFilter === st ? "active" : ""}`}
            onClick={() => {
              setStatusFilter(st);
              setPage(1);
            }}
          >
            {st ? st.toUpperCase() : "All Statuses"}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p>Loading payments…</p>
      ) : total === 0 ? (
        <div className="ord-empty" style={{ color: "#0f172a" }}>
          <h3>No payment transactions found</h3>
        </div>
      ) : (
        <div className="ord-list">
          {payments.map((pay) => (
            <div key={pay._id} className="ord-card" style={{ color: "#0f172a" }}>
              <div className="ord-card-top">
                <div>
                  <strong>{pay.transactionId || pay.checkoutGroupId}</strong> ·
                  Customer: <span>{pay.customer?.username}</span> (
                  {pay.customer?.email})
                  <div className="ord-date">
                    Created: {new Date(pay.createdAt).toLocaleString()}
                    {pay.paidAt &&
                      ` · Paid: ${new Date(pay.paidAt).toLocaleString()}`}
                  </div>
                </div>

                <div className="ord-badges">
                  <span className="ord-badge">
                    {pay.gateway || pay.method}
                  </span>
                  <span className={`ord-pay-badge ${pay.status}`}>
                    {pay.status}
                  </span>
                </div>
              </div>

              <div className="ord-card-bottom">
                <div>
                  <strong>Linked Orders:</strong>{" "}
                  {(pay.orders || [])
                    .map((o) => `${o.orderNumber} (${o.status})`)
                    .join(", ") || "—"}
                </div>
                <div className="ord-total">
                  Amount: ${Number(pay.amount).toFixed(2)} {pay.currency}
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
          <nav aria-label="Payment pages">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((current) => current - 1)}
            >
              ‹ Prev
            </button>
            {pageNumbers.map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  aria-current={pageNumber === page ? "page" : undefined}
                  disabled={isLoading}
                  onClick={() => setPage(pageNumber)}
                >
                  {pageNumber}
                </button>
              ))}
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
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