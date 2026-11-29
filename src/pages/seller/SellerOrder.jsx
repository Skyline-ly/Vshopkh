
import { useState } from "react";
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

export default function SellerOrders() {
    const qc = useQueryClient();

    const [statusFilter, setStatusFilter] = useState("");
    const [trackingInputs, setTrackingInputs] = useState({});
    const [proofFiles, setProofFiles] = useState({});
    const [errMsg, setErrMsg] = useState("");

    // Fetch seller orders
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

    // Update order status
    const statusMut = useMutation({
        mutationFn: ({ orderId, payload }) =>
            updateOrderStatus(orderId, payload),

        onSuccess: () => {
            setErrMsg("");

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

    // Advance order status
    const handleAdvance = (ord, nextStatus) => {
        setErrMsg("");

        // Complete order requires delivery proof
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

        // Update normal order status
        statusMut.mutate({
            orderId: ord._id,
            payload: {
                status: nextStatus,
                trackingCode: trackingInputs[ord._id] || "",
            },
        });
    };

    // Extract orders
    const orders = data?.data || [];

    return (
        <div
            className="ord-page"
            style={{ color: "#f8fafc" }}
        >
            {/* Header */}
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

            {/* Status Tabs */}
            <div className="ord-tabs">
                {TABS.map((st) => (
                    <button
                        key={st || "all"}
                        type="button"
                        className={`ord-tab ${statusFilter === st ? "active" : ""
                            }`}
                        onClick={() => {
                            setStatusFilter(st);
                            setErrMsg("");
                        }}
                    >
                        {st || "All"}
                    </button>
                ))}
            </div>

            {/* Error Message */}
            {errMsg && (
                <div className="ord-error">
                    {errMsg}
                </div>
            )}

            {/* Query Error */}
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
                <div className="ord-list">
                    {orders.map((ord) => {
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
                                {/* Order Header */}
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

                                    {/* Order Badges */}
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

                                {/* Order Items */}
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

                                {/* Shipping Information */}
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
                                            {ord.shippingAddress?.street},{" "}
                                            {ord.shippingAddress?.city}
                                        </div>

                                        {ord.note && (
                                            <div>
                                                <strong>Note:</strong>{" "}
                                                {ord.note}
                                            </div>
                                        )}

                                        {/* Tracking Code */}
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

                                        {/* Delivery Proof Upload */}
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

                                        {/* Uploaded Proof */}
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

                                    {/* Order Total and Actions */}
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
                                            {/* Advance Status */}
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

                                            {/* Cancel Order */}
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
        </div>
    );
}
