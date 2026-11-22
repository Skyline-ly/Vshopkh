import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";
import "../../styles/profile.css";

export default function ProfilePage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.get("/user/me").then((r) => r.data),
  });

  const user = data?.data;


  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [profileMsg, setProfileMsg] = useState("");


  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: "Home",
    recipientName: "",
    phone: "",
    street: "",
    city: "",
    province: "",
    isDefault: false,
  });
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    setUsername(user.username || "");
    setPhone(user.phone || "");
  }, [user]);

  const saveProfile = useMutation({
    mutationFn: () => api.patch("/user/me", { username, phone }).then((r) => r.data),
    onSuccess: (res) => {
      setProfileMsg(res.message);
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (e) => setErrMsg(e.response?.data?.message || "Failed to update profile"),
  });

  const createAddress = useMutation({
    mutationFn: () => api.post("/user/me/addresses", addrForm).then((r) => r.data),
    onSuccess: () => {
      setShowAddrForm(false);
      setAddrForm({
        label: "Home",
        recipientName: "",
        phone: "",
        street: "",
        city: "",
        province: "",
        isDefault: false,
      });
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (e) => setErrMsg(e.response?.data?.message || "Failed to add address"),
  });

  const makeDefault = useMutation({
    mutationFn: (id) =>
      api.patch(`/user/me/addresses/${id}/default`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-profile"] }),
  });

  const removeAddress = useMutation({
    mutationFn: (id) =>
      api.delete(`/user/me/addresses/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-profile"] }),
  });

  if (isLoading || !user) return <div className="prof-page">Loading profile…</div>;

  const addresses = user.addresses || [];

  return (
    <div className="prof-page">
      <h1>Account &amp; Delivery Addresses</h1>

      {errMsg && <div className="prof-error">{errMsg}</div>}

      <div className="prof-grid">
        {/* Left: Personal Info */}
        <div className="prof-card">
          <h3>Personal Details</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveProfile.mutate();
            }}
            className="prof-form"
          >
            <label>Name</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <label>Email</label>
            <input value={user.email} disabled />

            <label>Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g., 012 345 678"
            />

            <button
              type="submit"
              className="btn-prof-primary"
              disabled={saveProfile.isPending}
            >
              {saveProfile.isPending ? "Saving…" : "Save Profile"}
            </button>
            {profileMsg && <p className="prof-ok">{profileMsg}</p>}
          </form>
        </div>

        {/* Right: Multiple Addresses */}
        <div className="prof-card">
          <div className="prof-card-head">
            <h3>Saved Addresses ({addresses.length})</h3>
            <button
              type="button"
              className="btn-prof-primary"
              onClick={() => setShowAddrForm((v) => !v)}
            >
              {showAddrForm ? "Cancel" : "+ Add New Address"}
            </button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createAddress.mutate();
              }}
              className="addr-form-box"
            >
              <div className="addr-row-2">
                <div>
                  <label>Label</label>
                  <select
                    value={addrForm.label}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, label: e.target.value })
                    }
                  >
                    <option value="Home">Home</option>
                    <option value="Office">Office</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label>Recipient Name *</label>
                  <input
                    value={addrForm.recipientName}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, recipientName: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="addr-row-2">
                <div>
                  <label>Phone Number *</label>
                  <input
                    value={addrForm.phone}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, phone: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label>City / District *</label>
                  <input
                    value={addrForm.city}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, city: e.target.value })
                    }
                    placeholder="e.g., Battambang"
                    required
                  />
                </div>
              </div>

              <label>Street / House No. *</label>
              <input
                value={addrForm.street}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, street: e.target.value })
                }
                placeholder="Street, village, commune..."
                required
              />

              <label className="addr-check">
                <input
                  type="checkbox"
                  checked={addrForm.isDefault}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, isDefault: e.target.checked })
                  }
                />
                Set as default delivery address
              </label>

              <button
                type="submit"
                className="btn-prof-primary"
                disabled={createAddress.isPending}
              >
                {createAddress.isPending ? "Saving…" : "Save Address"}
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="prof-muted">
              No saved addresses yet. Add one so you can select it during checkout.
            </p>
          ) : (
            <div className="addr-list">
              {addresses.map((addr) => (
                <div
                  key={addr._id}
                  className={`addr-item ${addr.isDefault ? "default" : ""}`}
                >
                  <div className="addr-item-top">
                    <span className="addr-label-tag">{addr.label}</span>
                    {addr.isDefault && (
                      <span className="addr-default-badge">Default</span>
                    )}
                  </div>

                  <strong>
                    {addr.recipientName} · {addr.phone}
                  </strong>
                  <p>
                    {addr.street}, {addr.city}
                    {addr.province ? `, ${addr.province}` : ""}
                  </p>

                  <div className="addr-actions">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => makeDefault.mutate(addr._id)}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="danger"
                      onClick={() => removeAddress.mutate(addr._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
