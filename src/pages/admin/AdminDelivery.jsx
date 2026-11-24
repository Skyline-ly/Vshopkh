import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import api from "../../api/axios";

const PAGE_SIZE = 15;

export default function AdminDeliveries() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [fee, setFee] = useState("");
  const [estimatedDays, setEstimatedDays] = useState("1–2 days");
  const [editingId, setEditingId] = useState(null);
  const [errMsg, setErrMsg] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-deliveries"],
    queryFn: () => api.get("/delivery").then((r) => r.data),
  });

  const companies = data?.data || [];
  const pageCount = Math.max(1, Math.ceil(companies.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleCompanies = companies.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const firstResult =
    companies.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const lastResult = Math.min(currentPage * PAGE_SIZE, companies.length);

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
      setPage(1);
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
    <div className="admin-delivery-page">
      <h1>Delivery Companies</h1>
      <p className="delivery-subtitle">
        Manage couriers and shipping fees shown to customers at checkout
      </p>

      {errMsg && <p className="delivery-error">{errMsg}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMut.mutate();
        }}
        className="delivery-form"
      >
        <input
          className="delivery-input"
          placeholder="Courier Name (e.g., J&T Express)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className="delivery-input"
          type="number"
          step="0.01"
          min="0"
          placeholder="Fee ($)"
          value={fee}
          onChange={(e) => setFee(e.target.value)}
          required
        />
        <input
          className="delivery-input"
          placeholder="ETA (e.g., 1–2 days)"
          value={estimatedDays}
          onChange={(e) => setEstimatedDays(e.target.value)}
        />
        <button
          type="submit"
          disabled={saveMut.isPending}
          className="delivery-add-button"
        >
          {editingId ? "Update" : "+ Add"}
        </button>
      </form>

      {isLoading ? (
        <p className="delivery-loading">Loading…</p>
      ) : (
        <div className="delivery-table-wrap">
          <table className="delivery-table">
            <thead>
              <tr>
                <th>Courier Name</th>
                <th>Shipping Fee</th>
                <th>ETA</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleCompanies.map((c) => (
                <tr key={c._id}>
                  <td className="delivery-company-name">{c.name}</td>
                  <td>${Number(c.fee).toFixed(2)}</td>
                  <td className="delivery-company-eta">{c.estimatedDays}</td>
                  <td>
                    <button
                      type="button"
                      className={`delivery-status ${
                        c.isActive ? "active" : "inactive"
                      }`}
                      disabled={toggleActiveMut.isPending}
                      onClick={() => toggleActiveMut.mutate(c)}
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td>
                    <div className="delivery-actions">
                      <button
                        type="button"
                        className="delivery-edit-button"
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
                        type="button"
                        className="delivery-delete-button"
                        onClick={() => {
                          if (window.confirm(`Delete ${c.name}?`)) {
                            deleteMut.mutate(c._id);
                          }
                        }}
                      >
                        Delete
                      </button>
                      <details className="delivery-more-actions">
                        <summary aria-label={`More actions for ${c.name}`}>
                          <MoreHorizontal size={16} aria-hidden="true" />
                        </summary>
                        <div className="delivery-more-menu">
                          <button
                            type="button"
                            disabled={toggleActiveMut.isPending}
                            onClick={() => toggleActiveMut.mutate(c)}
                          >
                            {c.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              ))}
              {companies.length === 0 && (
                <tr>
                  <td colSpan={5} className="delivery-empty">
                    No delivery companies added yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {!isLoading && companies.length > 0 && (
        <div className="admin-list-pagination delivery-pagination">
          <span>
            Showing {firstResult}–{lastResult} of {companies.length} results
          </span>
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
        </div>
      )}
    </div>
  );
}
