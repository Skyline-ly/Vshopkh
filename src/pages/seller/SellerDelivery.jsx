import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";

export default function SellerDeliverySettings() {
  const qc = useQueryClient();
  const [selectedIds, setSelectedIds] = useState([]);
  const [okMsg, setOkMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const { data: deliveriesRes, isLoading: loadingCouriers } = useQuery({
    queryKey: ["public-deliveries"],
    queryFn: () => api.get("/delivery/public").then((r) => r.data),
  });

  const { data: profileRes, isLoading: loadingProfile } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.get("/user/me").then((r) => r.data),
  });

  const couriers = deliveriesRes?.data || [];
  const savedIds = profileRes?.data?.enabledDeliveries || [];

  useEffect(() => {
    if (savedIds.length > 0) {
      setSelectedIds(savedIds.map(String));
    } else if (couriers.length > 0) {
      setSelectedIds(couriers.map((c) => String(c._id)));
    }
  }, [savedIds, couriers]);

  const saveMut = useMutation({
    mutationFn: () =>
      api
        .patch("/delivery/me/deliveries", { deliveryIds: selectedIds })
        .then((r) => r.data),
    onSuccess: (res) => {
      setErrMsg("");
      setOkMsg(res.message || "Shop delivery options updated");
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (err) => {
      setOkMsg("");
      setErrMsg(
        err.response?.data?.message || "Failed to update delivery options"
      );
    },
  });

  const toggleId = (id) => {
    setOkMsg("");
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  if (loadingCouriers || loadingProfile) {
    return <div style={{ padding: 24 }}>Loading delivery settings…</div>;
  }

  return (
    <div style={{ padding: 24, maxWidth: 680, color: "#0f172a" }}>
      <h1 style={{ margin: "0 0 6px" }}>Shop Delivery Settings</h1>
      <p style={{ color: "#64748b", marginBottom: 20 }}>
        Select which platform delivery companies your shop supports. Customers
        will choose from your enabled couriers at checkout.
      </p>

      {errMsg && (
        <div
          style={{
            background: "#fee2e2",
            color: "#b91c1c",
            padding: 12,
            borderRadius: 8,
            marginBottom: 14,
          }}
        >
          {errMsg}
        </div>
      )}
      {okMsg && (
        <div
          style={{
            background: "#dcfce7",
            color: "#15803d",
            padding: 12,
            borderRadius: 8,
            marginBottom: 14,
          }}
        >
          {okMsg}
        </div>
      )}

      {couriers.length === 0 ? (
        <p style={{ color: "#64748b" }}>
          No delivery companies configured by admin yet.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {couriers.map((c) => {
            const idStr = String(c._id);
            const checked = selectedIds.includes(idStr);
            return (
              <label
                key={c._id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: 14,
                  borderRadius: 10,
                  background: checked ? "#ecfdf5" : "#ffffff",
                  border: checked ? "1px solid #059669" : "1px solid #cbd5e1",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleId(idStr)}
                />
                <div style={{ flex: 1 }}>
                  <strong>{c.name}</strong>
                  <div style={{ fontSize: 13, color: "#64748b" }}>
                    Estimated: {c.estimatedDays}
                  </div>
                </div>
                <strong>${Number(c.fee).toFixed(2)}</strong>
              </label>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => saveMut.mutate()}
        disabled={selectedIds.length === 0 || saveMut.isPending}
        style={{
          marginTop: 18,
          background: "#059669",
          color: "#ffffff",
          border: "none",
          padding: "10px 18px",
          borderRadius: 8,
          fontWeight: 600,
          cursor: selectedIds.length === 0 ? "not-allowed" : "pointer",
          opacity: selectedIds.length === 0 ? 0.5 : 1,
        }}
      >
        {saveMut.isPending ? "Saving…" : "Save Shop Couriers"}
      </button>
    </div>
  );
}
