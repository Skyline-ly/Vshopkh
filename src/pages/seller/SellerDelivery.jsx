import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";
import LoadingSpinner from "../../components/LoadingSpinner";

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
    return (
      <div className="seller-deliveries__loading">
        <LoadingSpinner label="Loading delivery settings" />
      </div>
    );
  }

  return (
    <section className="seller-deliveries">
      <h1>Shop Delivery Settings</h1>
      <p className="seller-deliveries__description">
        Select which platform delivery companies your shop supports.
      </p>

      {errMsg && (
        <div className="seller-deliveries__alert is-error" role="alert">
          {errMsg}
        </div>
      )}
      {okMsg && (
        <div className="seller-deliveries__alert is-success" role="status">
          {okMsg}
        </div>
      )}

      {couriers.length === 0 ? (
        <p className="seller-deliveries__empty">
          No delivery companies configured by admin yet.
        </p>
      ) : (
        <div className="seller-deliveries__options">
          {couriers.map((c) => {
            const idStr = String(c._id);
            const checked = selectedIds.includes(idStr);
            return (
              <label
                key={c._id}
                className={`seller-deliveries__option${
                  checked ? " is-selected" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleId(idStr)}
                />
                <div className="seller-deliveries__details">
                  <strong>{c.name}</strong>
                  <div className="seller-deliveries__eta">
                    Estimated: {c.estimatedDays}
                  </div>
                </div>
                <strong className="seller-deliveries__fee">
                  ${Number(c.fee).toFixed(2)}
                </strong>
              </label>
            );
          })}
        </div>
      )}

      <button
        type="button"
        className="seller-deliveries__save"
        onClick={() => saveMut.mutate()}
        disabled={selectedIds.length === 0 || saveMut.isPending}
      >
        {saveMut.isPending ? "Saving…" : "Save Shop Couriers"}
      </button>
    </section>
  );
}
