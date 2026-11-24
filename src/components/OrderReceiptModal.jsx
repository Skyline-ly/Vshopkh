export default function OrderReceiptModal({ order, onClose }) {
  if (!order) return null;

  return (
    <div className="ord-modal-backdrop">
      <div className="ord-modal-card" style={{ maxWidth: 520 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>Packing Slip &amp; Order Receipt</h3>
          <button type="button" className="btn-ord-secondary" onClick={onClose}>
            ✕
          </button>
        </div>

        <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "12px 0" }} />

        <div style={{ fontSize: 14, lineHeight: 1.6 }}>
          <div><strong>Order Number:</strong> {order.orderNumber}</div>
          <div><strong>Date:</strong> {new Date(order.createdAt).toLocaleString()}</div>
          <div>
            <strong>Payment:</strong> {order.paymentMethod} ({order.paymentStatus.toUpperCase()})
          </div>
          <div>
            <strong>Courier:</strong> {order.deliveryCompany}
            {order.trackingCode ? ` · Tracking: ${order.trackingCode}` : ""}
          </div>
        </div>

        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: 10,
            margin: "12px 0",
            fontSize: 13,
          }}
        >
          <strong>Deliver To:</strong>
          <div>
            {order.shippingAddress?.recipientName} · {order.shippingAddress?.phone}
          </div>
          <div>
            {order.shippingAddress?.street}, {order.shippingAddress?.city}
            {order.shippingAddress?.province ? `, ${order.shippingAddress.province}` : ""}
          </div>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #cbd5e1", textAlign: "left" }}>
              <th style={{ padding: "6px 0" }}>Item</th>
              <th style={{ padding: "6px 0" }}>Qty</th>
              <th style={{ padding: "6px 0", textAlign: "right" }}>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "6px 0" }}>
                  <strong>{item.name}</strong>
                  {item.variantLabel && (
                    <div style={{ color: "#64748b", fontSize: 12 }}>{item.variantLabel}</div>
                  )}
                </td>
                <td style={{ padding: "6px 0" }}>×{item.quantity}</td>
                <td style={{ padding: "6px 0", textAlign: "right" }}>
                  ${Number(item.subtotal).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ textAlign: "right", marginTop: 12, fontSize: 14 }}>
          <div>Items Subtotal: ${Number(order.itemsSubtotal).toFixed(2)}</div>
          <div>Delivery Fee: ${Number(order.deliveryFee).toFixed(2)}</div>
          <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>
            Total: ${Number(order.totalAmount).toFixed(2)}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
          <button
            type="button"
            className="btn-ord-primary"
            onClick={() => window.print()}
          >
            Print Receipt
          </button>
          <button type="button" className="btn-ord-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
