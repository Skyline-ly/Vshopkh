import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";

export default function AdminDeliveries() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [fee, setFee] = useState("");
  const [estimatedDays, setEstimatedDays] = useState("1–2 days");
  const [editingId, setEditingId] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-deliveries"],
    queryFn: () => api.get("/delivery").then((r) => r.data),
  });

  const companies = data?.data || [];

  const saveMut = useMutation({
    mutationFn: () => {
      const payload = { name, fee: Number(fee), estimatedDays };
      return editingId
        ? api.put(`/delivery/${editingId}`, payload).then((r) => r.data)
        : api.post("/delivery/create", payload).then((r) => r.data);
    },
    onSuccess: () => {
      setName("");
      setFee("");
      setEstimatedDays("1–2 days");
      setEditingId(null);
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["admin-deliveries"] });
    },
    onError: (err) => setErrMsg(err.response?.data?.message || "Failed to save"),
  });

  const toggleActiveMut = useMutation({
    mutationFn: (c) =>
      api.put(`/delivery/${c._id}`, { isActive: !c.isActive }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-deliveries"] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id) => api.delete(`/delivery/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-deliveries"] }),
  });

  return (
    <div style={{ padding: 24, color: "#f8fafc", maxWidth: 860 }}>
      <h1>Delivery Companies</h1>
      <p style={{ color: "#94a3b8", marginBottom: 20 }}>
        Manage couriers and shipping fees shown to customers at checkout
      </p>

      {errMsg && <p style={{ color: "#fca5a5" }}>{errMsg}</p>}

   
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMut.mutate();
        }}
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr 1.2fr auto",
          gap: 10,
          background: "#1e293b",
          padding: 16,
          borderRadius: 12,
          marginBottom: 20,
        }}
      >
        <input
          placeholder="Courier Name (e.g., J&T Express)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          style={{ padding: 9, borderRadius: 8 }}
        />
        <input
          type="number"
          step="0.01"
          min="0"
          placeholder="Fee ($)"
          value={fee}
          onChange={(e) => setFee(e.target.value)}
          required
          style={{ padding: 9, borderRadius: 8 }}
        />
        <input
          placeholder="ETA (e.g., 1–2 days)"
          value={estimatedDays}
          onChange={(e) => setEstimatedDays(e.target.value)}
          style={{ padding: 9, borderRadius: 8 }}
        />
        <button
          type="submit"
          disabled={saveMut.isPending}
          style={{
            background: "#2563eb",
            color: "#fff",
            border: "none",
            padding: "9px 16px",
            borderRadius: 8,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {editingId ? "Update" : "+ Add"}
        </button>
      </form>

      {/* List */}
      {isLoading ? (
        <p>Loading…</p>
      ) : (
        <div style={{ background: "#1e293b", borderRadius: 12, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#0f172a", color: "#94a3b8", fontSize: 12 }}>
                <th style={{ padding: 12 }}>Courier Name</th>
                <th style={{ padding: 12 }}>Shipping Fee</th>
                <th style={{ padding: 12 }}>ETA</th>
                <th style={{ padding: 12 }}>Status</th>
                <th style={{ padding: 12 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c._id} style={{ borderTop: "1px solid #334155" }}>
                  <td style={{ padding: 12, fontWeight: 600 }}>{c.name}</td>
                  <td style={{ padding: 12 }}>${Number(c.fee).toFixed(2)}</td>
                  <td style={{ padding: 12, color: "#94a3b8" }}>{c.estimatedDays}</td>
                  <td style={{ padding: 12 }}>
                    <button
                      onClick={() => toggleActiveMut.mutate(c)}
                      style={{
                        background: c.isActive ? "#15803d" : "#475569",
                        color: "#fff",
                        border: "none",
                        padding: "4px 10px",
                        borderRadius: 999,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td style={{ padding: 12, display: "flex", gap: 8 }}>
                    <button
                      onClick={() => {
                        setEditingId(c._id);
                        setName(c.name);
                        setFee(c.fee);
                        setEstimatedDays(c.estimatedDays);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete ${c.name}?`)) {
                          deleteMut.mutate(c._id);
                        }
                      }}
                      style={{ color: "#f87171" }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {companies.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ padding: 20, textAlign: "center", color: "#94a3b8" }}>
                    No delivery companies added yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
