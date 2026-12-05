import { Fragment, useEffect, useMemo, useState } from "react";
import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";
import {
    getSellerOrders,
    updateOrderStatus,
} from "../../api/order";
import DateRangeFilter from "../../components/DateRangeFilter";
import LoadingSpinner from "../../components/LoadingSpinner";
const NEXT_STEP = {
    Paid: {
        label: "Confirm Order",
        next: "Confirmed",
    },
    Confirmed: {
        label: "Start Processing",
        next: "Processing",
    },
    Processing: {
        label: "Mark Ready for Pickup",
        next: "Ready for Pickup",
    },
    "Ready for Pickup": {
        label: "Mark Picked Up",
        next: "Picked Up",
    },
    "Picked Up": {
        label: "Complete Order (With Proof)",
        next: "Completed",
    },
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
const ORDERS_PER_PAGE = 20;
const EMPTY_ORDERS = [];

export default function SellerOrders() {
    const qc = useQueryClient();

    const [statusFilter, setStatusFilter] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [page, setPage] = useState(1);
    const [expandedOrderId, setExpandedOrderId] = useState(null);
    const [trackingInputs, setTrackingInputs] = useState({});
    const [proofFiles, setProofFiles] = useState({});
    const [errMsg, setErrMsg] = useState("");
    const [receiptOrder, setReceiptOrder] = useState(null);


    const {
        data,
        isLoading,
        isError,
        error,
    } = useQuery({
            queryKey: ["seller-orders", statusFilter, startDate, endDate],
        queryFn: () =>
                getSellerOrders({
                    ...(statusFilter ? { status: statusFilter } : {}),
                    ...(startDate ? { startDate } : {}),
                    ...(endDate ? { endDate } : {}),
                }),
    });


    const statusMut = useMutation({
        mutationFn: ({ orderId, payload }) =>
            updateOrderStatus(orderId, payload),

        onSuccess: (_data, variables) => {
            setErrMsg("");

            if (variables.receiptOrder) {
                setReceiptOrder(variables.receiptOrder);
            }

            qc.invalidateQueries({
                queryKey: ["seller-orders"],
            });
        },

        onError: (e) => {
            setErrMsg(
                e.response?.data?.message ||
                "Failed to update order"
            );
        },
    });

    useEffect(() => {
        if (!receiptOrder) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") setReceiptOrder(null);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [receiptOrder]);

    const handleAdvance = (ord, nextStatus) => {
        setErrMsg("");

        if (nextStatus === "Completed") {
            const file = proofFiles[ord._id];

            if (!file) {
                setErrMsg(
                    "Please select a delivery proof image before completing the order."
                );
                return;
            }

            const fd = new FormData();

            fd.append("status", "Completed");
            fd.append("proofImage", file);

            statusMut.mutate({
                orderId: ord._id,
                payload: fd,
            });

            return;
        }

        statusMut.mutate({
            orderId: ord._id,
            payload: {
                status: nextStatus,
                trackingCode: trackingInputs[ord._id] || "",
            },
            receiptOrder: nextStatus === "Processing" ? ord : null,
        });
    };

    const orders = data?.data || EMPTY_ORDERS;
    const filteredOrders = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        if (!query) return orders;

        return orders.filter((order) =>
            [
                order.orderNo,
                order.user?.username,
                order.user?.email,
                ...(order.items || []).map((item) => item.name),
            ]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(query))
        );
    }, [orders, searchTerm]);
    const hasActiveFilters = Boolean(
        searchTerm.trim() || startDate || endDate || statusFilter
    );
    const pageCount = Math.max(
        1,
        Math.ceil(filteredOrders.length / ORDERS_PER_PAGE)
    );
    const currentPage = Math.min(page, pageCount);
    const pageNumbers = Array.from(
        { length: Math.min(5, pageCount) },
        (_, index) =>
            Math.max(1, Math.min(currentPage - 2, pageCount - 4)) + index
    );
    const visibleOrders = filteredOrders.slice(
        (currentPage - 1) * ORDERS_PER_PAGE,
        currentPage * ORDERS_PER_PAGE
    );

    return (
        <div
            className="ord-page admin-orders-page seller-orders-page"
            style={{ color: "#f8fafc" }}
        >
            <div className="ord-header">
                <div>
                    <h1 style={{ margin: 0 }}>
                        Shop Orders
                    </h1>

                    <p
                        className="ord-subtitle"
                        style={{ color: "#94a3b8" }}
                    >
                        Confirm paid orders, pack &amp; hand off to
                        courier, and upload delivery proof to unlock payout.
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
                                setErrMsg("");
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
                <label className="admin-orders-search">
                    <span className="sr-only">Search orders, customers, and items</span>
                    <input
                        type="search"
                        value={searchTerm}
                        placeholder="Search orders, customers, or items"
                        onChange={(event) => {
                            setSearchTerm(event.target.value);
                            setPage(1);
                        }}
                    />
                </label>
            </div>

            {errMsg && (
                <div className="ord-error">
                    {errMsg}
                </div>
            )}

            {isError ? (
                <div className="ord-error">
                    {error?.response?.data?.message ||
                        "Failed to load shop orders."}
                </div>
            ) : isLoading ? (
                <LoadingSpinner label="Loading shop orders" />
            ) : filteredOrders.length === 0 ? (
                <div className="ord-empty">
                    <h3>
                        {hasActiveFilters
                            ? "No orders match your filters"
                            : "No shop orders found"}
                    </h3>
                </div>
            ) : (
                <div className="admin-orders-results">
                    <div className="admin-orders-table-wrap">
                        <table className="admin-orders-table">
                            <thead>
                                <tr>
                                    <th scope="col">Order ID</th>
                                    <th scope="col">Customer</th>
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
                                    const action = NEXT_STEP[ord.status];
                                    const canCancel = ![
                                        "Picked Up",
                                        "Completed",
                                        "Cancelled",
                                    ].includes(ord.status);
                                    const isExpanded = expandedOrderId === ord._id;
                                    const statusTone = [
                                        "Completed",
                                        "Picked Up",
                                        "Paid",
                                    ].includes(ord.status)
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

                                    return (
                                        <Fragment key={ord._id}>
                                            <tr>
                                                <td className="admin-orders-id">
                                                    {ord.orderNo}
                                                </td>
                                                <td>
                                                    <strong>{ord.user?.username || "—"}</strong>
                                                    {ord.user?.email && (
                                                        <small className="seller-orders-email">
                                                            {ord.user.email}
                                                        </small>
                                                    )}
                                                </td>
                                                <td>{(ord.items || []).length}</td>
                                                <td>
                                                    <span className={`admin-orders-status ${statusTone}`}>
                                                        {ord.status}
                                                    </span>
                                                    {ord.status === "Completed" && (
                                                        <small className="seller-orders-payout">
                                                            Payout: {ord.payoutStatus?.replace("_", " ") || "pending"}
                                                        </small>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className="admin-orders-payment">
                                                        {ord.payment?.method || "KHQR"}
                                                    </span>
                                                    <span
                                                        className={`admin-orders-payment-state ${ord.payment?.status === "paid" ? "is-paid" : ""}`}
                                                    >
                                                        {ord.payment?.status || "unpaid"}
                                                    </span>
                                                </td>
                                                <td className="admin-orders-total">
                                                    ${Number(ord.totalAmount || 0).toFixed(2)}
                                                </td>
                                                <td>
                                                    {new Date(ord.createdAt).toLocaleDateString()}
                                                </td>
                                                <td>
                                                    <div className="admin-orders-actions">
                                                        <button
                                                            type="button"
                                                            aria-expanded={isExpanded}
                                                            onClick={() =>
                                                                setExpandedOrderId(
                                                                    isExpanded ? null : ord._id
                                                                )
                                                            }
                                                        >
                                                            {isExpanded ? "Hide" : "Details"}
                                                        </button>
                                                        {canCancel && (
                                                            <button
                                                                type="button"
                                                                className="admin-orders-cancel-button"
                                                                disabled={statusMut.isPending}
                                                                onClick={() => {
                                                                    if (window.confirm("Cancel this order?")) {
                                                                        setErrMsg("");
                                                                        statusMut.mutate({
                                                                            orderId: ord._id,
                                                                            payload: { status: "Cancelled" },
                                                                        });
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
                                                <tr className="admin-orders-details-row">
                                                    <td colSpan={8}>
                                                        <div className="admin-orders-details seller-orders-details">
                                                            <div>
                                                                <h3>Order items</h3>
                                                                <ul>
                                                                    {(ord.items || []).map((item, index) => (
                                                                        <li key={item._id || index}>
                                                                            <span>
                                                                                <strong>{item.name}</strong>
                                                                                {item.combinationKey && ` (${item.combinationKey})`}
                                                                                {" × "}{item.quantity}
                                                                            </span>
                                                                            <span>${Number(item.total || 0).toFixed(2)}</span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                                {ord.note && <p><strong>Note:</strong> {ord.note}</p>}
                                                            </div>
                                                            <div>
                                                                <h3>Delivery details</h3>
                                                                <p>
                                                                    <strong>Courier:</strong> {ord.deliveryCompany?.name || "N/A"}
                                                                    {" · Shipping: $"}{Number(ord.shippingFee || 0).toFixed(2)}
                                                                </p>
                                                                {ord.trackingCode && (
                                                                    <p><strong>Tracking:</strong> {ord.trackingCode}</p>
                                                                )}
                                                                <p>
                                                                    <strong>Deliver to:</strong>{" "}
                                                                    {[
                                                                        ord.shippingAddress?.recipientName,
                                                                        ord.shippingAddress?.phone,
                                                                        ord.shippingAddress?.street,
                                                                        ord.shippingAddress?.province,
                                                                    ].filter(Boolean).join(", ") || "—"}
                                                                </p>
                                                                {ord.deliveryProof?.url && (
                                                                    <p>
                                                                        <strong>Proof uploaded:</strong>{" "}
                                                                        <a href={ord.deliveryProof.url} target="_blank" rel="noreferrer">
                                                                            View delivery proof
                                                                        </a>
                                                                    </p>
                                                                )}
                                                                {ord.status === "Processing" && (
                                                                    <label className="seller-orders-field">
                                                                        Tracking code
                                                                        <input
                                                                            type="text"
                                                                            placeholder="Enter courier tracking code"
                                                                            value={trackingInputs[ord._id] || ""}
                                                                            onChange={(event) =>
                                                                                setTrackingInputs((previous) => ({
                                                                                    ...previous,
                                                                                    [ord._id]: event.target.value,
                                                                                }))
                                                                            }
                                                                        />
                                                                    </label>
                                                                )}
                                                                {ord.status === "Picked Up" && (
                                                                    <label className="seller-orders-field">
                                                                        Delivery proof photo (required)
                                                                        <input
                                                                            type="file"
                                                                            accept="image/*"
                                                                            onChange={(event) =>
                                                                                setProofFiles((previous) => ({
                                                                                    ...previous,
                                                                                    [ord._id]: event.target.files?.[0] || null,
                                                                                }))
                                                                            }
                                                                        />
                                                                        {proofFiles[ord._id] && (
                                                                            <small>Selected: {proofFiles[ord._id].name}</small>
                                                                        )}
                                                                    </label>
                                                                )}
                                                                <div className="seller-orders-detail-actions">
                                                                    {action && (
                                                                        <button
                                                                            type="button"
                                                                            className="btn-ord-primary"
                                                                            disabled={statusMut.isPending}
                                                                            onClick={() => handleAdvance(ord, action.next)}
                                                                        >
                                                                            {statusMut.isPending ? "Updating..." : action.label}
                                                                        </button>
                                                                    )}
                                                                    {["Processing", "Completed"].includes(ord.status) && (
                                                                        <button
                                                                            type="button"
                                                                            className="seller-order-receipt-trigger"
                                                                            onClick={() => setReceiptOrder(ord)}
                                                                        >
                                                                            View Receipt
                                                                        </button>
                                                                    )}
                                                                </div>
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
                </div>
            )}

            {!isLoading && !isError && filteredOrders.length > 0 && (
                <footer className="admin-orders-pagination">
                    <span>
                        Page {currentPage} of {pageCount}
                    </span>
                    <div className="admin-orders-page-buttons">
                        <button
                            type="button"
                            aria-label="Previous page"
                            disabled={currentPage <= 1}
                            onClick={() => setPage(currentPage - 1)}
                        >
                            ‹
                        </button>
                        {pageNumbers.map((pageNumber) => (
                            <button
                                key={pageNumber}
                                type="button"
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
                            onClick={() => setPage(currentPage + 1)}
                        >
                            ›
                        </button>
                    </div>
                </footer>
            )}

            {receiptOrder && (
                <div
                    className="seller-order-receipt-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setReceiptOrder(null);
                        }
                    }}
                >
                    <section
                        className="seller-order-receipt-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="seller-order-receipt-title"
                    >
                        <div className="seller-order-receipt-actions">
                            <button
                                type="button"
                                className="seller-order-receipt-close"
                                onClick={() => setReceiptOrder(null)}
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                className="seller-order-receipt-print"
                                onClick={() => window.print()}
                            >
                                Print Receipt
                            </button>
                        </div>

                        <article className="seller-order-receipt">
                            <header className="seller-order-receipt-header">
                                <div>
                                    <h2 id="seller-order-receipt-title">ShopEveryday</h2>
                                    <p>Order packing receipt</p>
                                </div>
                                <div>
                                    <strong>Order {receiptOrder.orderNo}</strong>
                                    <span>
                                        {new Date(receiptOrder.createdAt).toLocaleString()}
                                    </span>
                                </div>
                            </header>

                            <section className="seller-order-receipt-recipient">
                                <h3>Ship to</h3>
                                <strong>
                                    {receiptOrder.shippingAddress?.recipientName || "—"}
                                </strong>
                                <span>
                                    {receiptOrder.shippingAddress?.phone || "—"}
                                </span>
                                <span>
                                    {[
                                        receiptOrder.shippingAddress?.street,
                                        receiptOrder.shippingAddress?.province,
                                    ]
                                        .filter(Boolean)
                                        .join(", ") || "—"}
                                </span>
                            </section>

                            <table className="seller-order-receipt-items">
                                <thead>
                                    <tr>
                                        <th>Item</th>
                                        <th>Qty</th>
                                        <th>Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(receiptOrder.items || []).map((item, index) => (
                                        <tr key={item._id || index}>
                                            <td>
                                                <strong>{item.name}</strong>
                                                {item.combinationKey && (
                                                    <span>{item.combinationKey}</span>
                                                )}
                                            </td>
                                            <td>{item.quantity}</td>
                                            <td>
                                                ${Number(item.total || 0).toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {receiptOrder.note && (
                                <p className="seller-order-receipt-note">
                                    <strong>Order note:</strong> {receiptOrder.note}
                                </p>
                            )}

                            <div className="seller-order-receipt-summary">
                                <span>
                                    Shipping ({receiptOrder.deliveryCompany?.name || "Courier"})
                                </span>
                                <strong>
                                    ${Number(receiptOrder.shippingFee || 0).toFixed(2)}
                                </strong>
                                {receiptOrder.trackingCode && (
                                    <>
                                        <span>Tracking code</span>
                                        <strong>{receiptOrder.trackingCode}</strong>
                                    </>
                                )}
                                <span className="seller-order-receipt-total-label">
                                    Order total
                                </span>
                                <strong className="seller-order-receipt-total">
                                    ${Number(receiptOrder.totalAmount || 0).toFixed(2)}
                                </strong>
                            </div>
                        </article>
                    </section>
                </div>
            )}
        </div>
    );
}
