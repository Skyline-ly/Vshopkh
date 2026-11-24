import { useEffect, useState } from "react";
import { checkPayWayPaymentStatus } from "../api/order";

export default function PayWayModal({ paywayData, onSuccess, onClose }) {
  const [statusText, setStatusText] = useState("Waiting for KHQR scan…");
  const [checking, setChecking] = useState(false);
  const [now, setNow] = useState(Date.now());

  const tranId = paywayData?.tran_id;
  const qrImage = paywayData?.qrImage;
  const amount = paywayData?.amount;
  const expiresAt = paywayData?.expiresAt;
  const expiresAtMs = expiresAt ? Date.parse(expiresAt) : Number.NaN;
  const remainingSeconds = Number.isFinite(expiresAtMs)
    ? Math.max(0, Math.ceil((expiresAtMs - now) / 1000))
    : null;

  useEffect(() => {
    if (!expiresAt) return;

    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  useEffect(() => {
    if (!tranId) return;

    const interval = setInterval(async () => {
      try {
        setChecking(true);
        const res = await checkPayWayPaymentStatus(tranId);
        const recordStatus = res?.paymentRecordStatus;

        if (recordStatus === "paid") {
          clearInterval(interval);
          setStatusText("Payment confirmed!");
          onSuccess?.();
        } else if (
          recordStatus === "failed" ||
          recordStatus === "cancelled" ||
          recordStatus === "expired"
        ) {
          clearInterval(interval);
          setStatusText(`Payment ${recordStatus}.`);
        }
      } catch (error) {
        const status = error.response?.status;
        setStatusText(
          error.response?.data?.message || "Unable to check payment status."
        );
        if (status >= 400 && status < 500) {
          clearInterval(interval);
        }
      } finally {
        setChecking(false);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [tranId, onSuccess]);

  if (!paywayData) return null;

  return (
    <div className="ord-modal-backdrop">
      <div
        className="ord-modal-card"
        style={{ maxWidth: 410, textAlign: "center" }}
      >
        <h3 style={{ margin: "0 0 4px" }}>ABA PayWay KHQR</h3>
        

        {amount && (
          <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 14 }}>
            ${Number(amount).toFixed(2)} USD
          </div>
        )}

        {remainingSeconds !== null && (
          <p
            aria-live="polite"
            style={{
              margin: "0 0 10px",
              color: remainingSeconds > 0 ? "#b45309" : "#dc2626",
              fontWeight: 700,
            }}
          >
            {remainingSeconds > 0
              ? `QR expires in ${Math.floor(remainingSeconds / 60)}:${String(
                  remainingSeconds % 60
                ).padStart(2, "0")}`
              : "QR code expired."}
          </p>
        )}

        {qrImage && (remainingSeconds === null || remainingSeconds > 0) && (
          <img
            src={
              qrImage.startsWith("data:")
                ? qrImage
                : `data:image/png;base64,${qrImage}`
            }
            alt="ABA PayWay KHQR"
            style={{
              width: 240,
              height: 240,
              objectFit: "contain",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 8,
              margin: "0 auto 14px",
              display: "block",
            }}
          />
        )}

        <p style={{ fontSize: 13, color: "#2563eb", fontWeight: 600 }}>
          {checking ? "Checking payment status…" : statusText}
        </p>

        <button
          type="button"
          className="btn-ord-secondary"
          onClick={onClose}
          style={{ marginTop: 12 }}
        >
          X
        </button>
      </div>
    </div>
  );
}


