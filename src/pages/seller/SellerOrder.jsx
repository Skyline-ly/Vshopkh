import { useEffect, useState } from "react";
import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";
import {
    getSellerOrders,
    updateOrderStatus,
} from "../../api/order";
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
const ORDERS_PER_PAGE = 15;

export default function SellerOrders() {
    const qc = useQueryClient();

    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(1);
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
        queryKey: ["seller-orders", statusFilter],
        queryFn: () =>
            getSellerOrders(
                statusFilter ? { status: statusFilter } : {}
            ),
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

    const orders = data?.data || [];
    const pageCount = Math.max(1, Math.ceil(orders.length / ORDERS_PER_PAGE));
    const currentPage = Math.min(page, pageCount);
    const visibleOrders = orders.slice(
        (currentPage - 1) * ORDERS_PER_PAGE,
        currentPage * ORDERS_PER_PAGE
    );

    return (
        <div
            className="ord-page"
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

            <div className="ord-tabs">
                {TABS.map((st) => (
                    <button
                        key={st || "all"}
                        type="button"
                        className={`ord-tab ${statusFilter === st ? "active" : ""
                            }`}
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
                <p>Loading shop orders…</p>
            ) : orders.length === 0 ? (
                <div
                    className="ord-empty"
                    style={{ color: "#0f172a" }}
                >
                    <h3>No shop orders found</h3>
                </div>
            ) : (
                <div className="ord-list" key={`${statusFilter}-${currentPage}`}>
                    {visibleOrders.map((ord) => {
                        const action = NEXT_STEP[ord.status];

                        const canCancel = ![
                            "Picked Up",
                            "Completed",
                            "Cancelled",
                        ].includes(ord.status);

                        return (
                            <div
                                key={ord._id}
                                className="ord-card"
                                style={{ color: "#0f172a" }}
                            >
                                <div className="ord-card-top">
                                    <div>
                                        <strong>{ord.orderNo}</strong>
                                        {" · Buyer: "}

                                        <span>
                                            {ord.user?.username}
                                        </span>

                                        {" ("}
                                        {ord.user?.email}
                                        {")"}

                                        <div className="ord-date">
                                            {new Date(
                                                ord.createdAt
                                            ).toLocaleString()}
                                        </div>
                                    </div>

                                    <div className="ord-badges">
                                        <span className="ord-badge">
                                            {ord.status}
                                        </span>

                                        <span
                                            className={`ord-pay-badge ${ord.payment?.status === "paid"
                                                    ? "paid"
                                                    : "unpaid"
                                                }`}
                                        >
                                            KHQR ({ord.payment?.status || "unpaid"})
                                        </span>

                                        {ord.status === "Completed" && (
                                            <span
                                                className={`ord-pay-badge ${ord.payoutStatus === "paid"
                                                        ? "paid"
                                                        : "unpaid"
                                                    }`}
                                            >
                                                Payout:{" "}
                                                {ord.payoutStatus?.replace(
                                                    "_",
                                                    " "
                                                ) || "pending"}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="ord-items">
                                    {(ord.items || []).map((item, idx) => (
                                        <div
                                            key={item._id || idx}
                                            className="ord-item-row"
                                        >
                                            <div>
                                                <strong>{item.name}</strong>

                                                {item.combinationKey && (
                                                    <span
                                                        style={{
                                                            color: "#64748b",
                                                            fontSize: 12,
                                                        }}
                                                    >
                                                        {" "}
                                                        ({item.combinationKey})
                                                    </span>
                                                )}

                                                {" "}× {item.quantity}
                                            </div>

                                            <span>
                                                $
                                                {Number(
                                                    item.total || 0
                                                ).toFixed(2)}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <div className="ord-card-bottom">
                                    <div className="ord-ship-info">
                                        <div>
                                            <strong>Courier:</strong>{" "}
                                            {ord.deliveryCompany?.name || "N/A"}
                                            {" ($"}
                                            {Number(
                                                ord.shippingFee || 0
                                            ).toFixed(2)}
                                            {")"}

                                            {ord.trackingCode && (
                                                <>
                                                    {" · Tracking: "}
                                                    {ord.trackingCode}
                                                </>
                                            )}
                                        </div>

                                        <div>
                                            <strong>Deliver to:</strong>{" "}
                                            {ord.shippingAddress?.recipientName}
                                            {" ("}
                                            {ord.shippingAddress?.phone}
                                            {") — "}
                                            {ord.shippingAddress?.street}
                                            {ord.shippingAddress?.province
                                              ? `, ${ord.shippingAddress.province}`
                                              : ""}
                                        </div>

                                        {ord.note && (
                                            <div>
                                                <strong>Note:</strong>{" "}
                                                {ord.note}
                                            </div>
                                        )}

                                        {ord.status === "Processing" && (
                                            <div style={{ marginTop: 8 }}>
                                                <input
                                                    type="text"
                                                    placeholder="Enter courier tracking code..."
                                                    value={
                                                        trackingInputs[ord._id] || ""
                                                    }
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

                                        {ord.status === "Picked Up" && (
                                            <div style={{ marginTop: 8 }}>
                                                <label
                                                    style={{
                                                        fontSize: 12,
                                                        fontWeight: 700,
                                                        display: "block",
                                                        marginBottom: 4,
                                                    }}
                                                >
                                                    Upload Delivery Proof Photo
                                                    (Required):
                                                </label>

                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) =>
                                                        setProofFiles((prev) => ({
                                                            ...prev,
                                                            [ord._id]:
                                                                e.target.files?.[0] || null,
                                                        }))
                                                    }
                                                />

                                                {proofFiles[ord._id] && (
                                                    <div
                                                        style={{
                                                            fontSize: 12,
                                                            marginTop: 4,
                                                            color: "#16a34a",
                                                        }}
                                                    >
                                                        Selected:{" "}
                                                        {proofFiles[ord._id].name}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {ord.deliveryProof?.url && (
                                            <div style={{ marginTop: 6 }}>
                                                <strong>Proof Uploaded:</strong>{" "}

                                                <a
                                                    href={ord.deliveryProof.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    View Delivery Proof
                                                </a>
                                            </div>
                                        )}
                                    </div>

                                    <div className="ord-total-box">
                                        <div className="ord-total">
                                            Total: $
                                            {Number(
                                                ord.totalAmount || 0
                                            ).toFixed(2)}
                                        </div>

                                        <div
                                            style={{
                                                display: "flex",
                                                gap: 8,
                                                flexWrap: "wrap",
                                                marginTop: 8,
                                            }}
                                        >
                                            {action && (
                                                <button
                                                    type="button"
                                                    className="btn-ord-primary"
                                                    disabled={statusMut.isPending}
                                                    onClick={() =>
                                                        handleAdvance(
                                                            ord,
                                                            action.next
                                                        )
                                                    }
                                                >
                                                    {statusMut.isPending
                                                        ? "Updating..."
                                                        : action.label}
                                                </button>
                                            )}

                                            {ord.status === "Processing" && (
                                                <button
                                                        type="button"
                                                        className="seller-order-receipt-trigger"
                                                        onClick={() => setReceiptOrder(ord)}
                                                >
                                                        View Receipt
                                                </button>
                                            )}

                                            {canCancel && (
                                                <button
                                                    type="button"
                                                    className="btn-ord-cancel"
                                                    disabled={statusMut.isPending}
                                                    onClick={() => {
                                                        if (
                                                            window.confirm(
                                                                "Cancel this order?"
                                                            )
                                                        ) {
                                                            setErrMsg("");

                                                            statusMut.mutate({
                                                                orderId: ord._id,
                                                                payload: {
                                                                    status: "Cancelled",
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

            {!isLoading && !isError && orders.length > 0 && (
                <footer className="admin-list-pagination">
                    <div>
                        <button
                            type="button"
                            disabled={currentPage <= 1}
                            onClick={() => setPage(currentPage - 1)}
                        >
                            ‹ Prev
                        </button>
                        <span>
                            {currentPage}/{pageCount}
                        </span>
                        <button
                            type="button"
                            disabled={currentPage >= pageCount}
                            onClick={() => setPage(currentPage + 1)}
                        >
                            Next ›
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
                                    <h2 id="seller-order-receipt-title">ShopL</h2>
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
