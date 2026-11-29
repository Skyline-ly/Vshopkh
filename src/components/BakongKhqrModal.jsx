import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { checkKhqrPayment } from "../api/order";

export default function BakongKhqrModal({ orderData, onSuccess, onClose }) {
  const [statusMsg, setStatusMsg] = useState(
    "Scan with Bakong or any KHQR bank app"
  );
  const [secondsLeft, setSecondsLeft] = useState(300);

  const orderId = orderData?.orderId;
  const qrCode = orderData?.qrCode;
  const totalAmount = orderData?.totalAmount;
  const qrExpiration = orderData?.qrExpiration;

  // 1. Live countdown timer based on qrExpiration
  useEffect(() => {
    if (!qrExpiration) return;

    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(qrExpiration).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [qrExpiration]);

  // 2. Poll GET /api/payment/khqr/:orderId/check every 3 seconds
  useEffect(() => {
    if (!orderId) return;

    const interval = setInterval(async () => {
      try {
        const res = await checkKhqrPayment(orderId);
        if (
          res?.paymentStatus === "paid" ||
          res?.data?.paidAt ||
          res?.data?.status === "Paid"
        ) {
          clearInterval(interval);
          setStatusMsg("Payment completed!");
          onSuccess?.(res.data);
        }
      } catch (err) {
        const status = err.response?.status;
        const msg = err.response?.data?.message || "";
        const providerStatus = err.response?.data?.providerStatus;
        if (
          status === 401 ||
          status === 403 ||
          providerStatus === 403 ||
          msg === "QR code has expired"
        ) {
          clearInterval(interval);
          setStatusMsg(
            msg || "Payment verification was rejected. Check your account and Bakong configuration."
          );
        }
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [orderId, onSuccess]);

  if (!orderData) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.72)",
        display: "grid",
        placeItems: "center",
        zIndex: 1000,
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          color: "#0f172a",
          borderRadius: 16,
          padding: 24,
          maxWidth: 380,
          width: "100%",
          textAlign: "center",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
        }}
      >
        <div
          style={{
            background: "#e11d48",
            color: "#ffffff",
            fontWeight: 800,
            padding: "8px 12px",
            borderRadius: 10,
            marginBottom: 14,
            letterSpacing: "0.05em",
          }}
        >
          KHQR PAYMENT
        </div>

        <div style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>
          ${Number(totalAmount || 0).toFixed(2)} USD
        </div>

        <div style={{ fontSize: 13, color: "#64748b", marginBottom: 14 }}>
          Expires in:{" "}
          <strong style={{ color: secondsLeft < 60 ? "#dc2626" : "#0f172a" }}>
            {mins}:{secs}
          </strong>
        </div>

        {qrCode && secondsLeft > 0 ? (
          <div
            style={{
              display: "inline-block",
              padding: 14,
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              marginBottom: 14,
            }}
          >
            <QRCodeCanvas value={qrCode} size={220} level="M" />
          </div>
        ) : (
          <div
            style={{
              padding: 24,
              background: "#fee2e2",
              color: "#b91c1c",
              borderRadius: 10,
              marginBottom: 14,
              fontWeight: 600,
            }}
          >
            KHQR Expired
          </div>
        )}

        <p
          style={{
            fontSize: 13,
            color: "#2563eb",
            fontWeight: 600,
            margin: "0 0 16px",
          }}
        >
          {statusMsg}
        </p>

        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              try {
                const res = await checkKhqrPayment(orderId);
                if (
                  res?.paymentStatus === "paid" ||
                  res?.data?.paidAt ||
                  res?.data?.status === "Paid"
                ) {
                  onSuccess?.(res.data);
                } else {
                  setStatusMsg("Payment not received yet — scan KHQR first.");
                }
              } catch (err) {
                setStatusMsg(
                  err.response?.data?.message ||
                    "Payment not received yet — scan KHQR first."
                );
              }
            }}
          >
            Check Payment Now
          </button>

          <button type="button" className="btn" onClick={onClose}>
            Pay Later
          </button>
        </div>
      </div>
    </div>
  );
}
