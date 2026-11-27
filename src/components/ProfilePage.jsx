import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../api/axios";
import "../styles/profile.css";

const EMPTY_ADDR = {
  label: "Home",
  recipientName: "",
  phone: "",
  street: "",
  city: "",
  province: "",
  isDefault: false,
};

export default function ProfilePage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.get("/user/me").then((r) => r.data),
  });

  const user = data?.data;

  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [profileMsg, setProfileMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState(null);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR);
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    setUsername(user.username || "");
    setPhone(user.phone || "");
  }, [user]);

  const uploadAvatar = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("avatar", avatarFile);
      return api
        .patch("/user/me/avatar", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        })
        .then((r) => r.data);
    },
    onSuccess: (res) => {
      setAvatarFile(null);
      setErrMsg("");
      setProfileMsg(res.message || "Avatar updated");
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to upload avatar"),
  });

  const saveProfile = useMutation({
    mutationFn: () =>
      api.patch("/user/me", { username, phone }).then((r) => r.data),
    onSuccess: (res) => {
      setErrMsg("");
      setProfileMsg(res.message);
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to update profile"),
  });

  const savePassword = useMutation({
    mutationFn: () =>
      api
        .patch("/user/me/password", { currentPassword, newPassword })
        .then((r) => r.data),
    onSuccess: (res) => {
      setErrMsg("");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwdMsg(res.message || "Password changed");
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to change password"),
  });

  const saveAddress = useMutation({
    mutationFn: () =>
      editingAddrId
        ? api
            .patch(`/user/me/addresses/${editingAddrId}`, addrForm)
            .then((r) => r.data)
        : api.post("/user/me/addresses", addrForm).then((r) => r.data),
    onSuccess: () => {
      setShowAddrForm(false);
      setEditingAddrId(null);
      setAddrForm(EMPTY_ADDR);
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to save address"),
  });

  const makeDefault = useMutation({
    mutationFn: (id) =>
      api.patch(`/user/me/addresses/${id}/default`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-profile"] }),
  });

  const removeAddress = useMutation({
    mutationFn: (id) =>
      api.delete(`/user/me/addresses/${id}`).then((r) => r.data),
    onSuccess: (_, id) => {
      if (editingAddrId === id) {
        setEditingAddrId(null);
        setShowAddrForm(false);
        setAddrForm(EMPTY_ADDR);
      }
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
  });

  const openEditAddress = (addr) => {
    setErrMsg("");
    setEditingAddrId(addr._id);
    setAddrForm({
      label: addr.label || "Home",
      recipientName: addr.recipientName || "",
      phone: addr.phone || "",
      street: addr.street || "",
      city: addr.city || "",
      province: addr.province || "",
      isDefault: Boolean(addr.isDefault),
    });
    setShowAddrForm(true);
  };

  if (isLoading || !user) {
    return <div className="prof-page">Loading profile…</div>;
  }

  const isCustomer = user.role === "customer";
  const addresses = user.addresses || [];

  const avatarSrc =
    user.avatar?.url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      user.username || "User"
    )}&background=2563eb&color=fff`;

  return (
    <div className="prof-page">
      <h1>
        {isCustomer
          ? "Account & Delivery Addresses"
          : `${user.role === "admin" ? "Admin" : "Seller"} Account Settings`}
      </h1>

      {errMsg && <div className="prof-error">{errMsg}</div>}

      <div
        className="prof-grid"
        style={
          !isCustomer
            ? { gridTemplateColumns: "1fr", maxWidth: 560 }
            : undefined
        }
      >
        {/* Left: Avatar, Personal Info & Password */}
        <div style={{ display: "grid", gap: 18, alignContent: "start" }}>
          <div className="prof-card">
            <h3>Profile Photo &amp; Personal Details</h3>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                marginBottom: 16,
              }}
            >
              <img
                src={avatarSrc}
                alt={user.username}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "2px solid #e2e8f0",
                }}
              />
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                />
                {avatarFile && (
                  <button
                    type="button"
                    className="btn-prof-primary"
                    style={{ marginTop: 8 }}
                    disabled={uploadAvatar.isPending}
                    onClick={() => uploadAvatar.mutate()}
                  >
                    {uploadAvatar.isPending ? "Uploading…" : "Save Photo"}
                  </button>
                )}
              </div>
            </div>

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

              <label>Role</label>
              <input
                value={user.role?.toUpperCase() || ""}
                disabled
                style={{ textTransform: "uppercase" }}
              />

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

          <div className="prof-card">
            <h3>Change Password</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newPassword !== confirmPassword) {
                  setErrMsg("New password and confirm password do not match");
                  return;
                }
                savePassword.mutate();
              }}
              className="prof-form"
            >
              <label>Current Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />

              <label>New Password (min 6 characters)</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
              />

              <label>Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
              />

              <button
                type="submit"
                className="btn-prof-primary"
                disabled={savePassword.isPending}
              >
                {savePassword.isPending ? "Updating…" : "Update Password"}
              </button>
              {pwdMsg && <p className="prof-ok">{pwdMsg}</p>}
            </form>
          </div>
        </div>

        {/* Right: Addresses (customers only) */}
        {isCustomer && (
          <div className="prof-card">
            <div className="prof-card-head">
              <h3>Saved Addresses ({addresses.length})</h3>
              <button
                type="button"
                className="btn-prof-primary"
                onClick={() => {
                  if (showAddrForm) {
                    setShowAddrForm(false);
                    setEditingAddrId(null);
                    setAddrForm(EMPTY_ADDR);
                  } else {
                    setEditingAddrId(null);
                    setAddrForm(EMPTY_ADDR);
                    setShowAddrForm(true);
                  }
                }}
              >
                {showAddrForm ? "Cancel" : "+ Add New Address"}
              </button>
            </div>

            {showAddrForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveAddress.mutate();
                }}
                className="addr-form-box"
              >
                <h4 style={{ marginTop: 0 }}>
                  {editingAddrId
                    ? "Edit Delivery Address"
                    : "New Delivery Address"}
                </h4>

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

                <label>Recipient Name *</label>
                <input
                  value={addrForm.recipientName}
                  onChange={(e) =>
                    setAddrForm({
                      ...addrForm,
                      recipientName: e.target.value,
                    })
                  }
                  required
                />

                <label>Phone Number *</label>
                <input
                  value={addrForm.phone}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, phone: e.target.value })
                  }
                  required
                />

                <label>City / District *</label>
                <input
                  value={addrForm.city}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, city: e.target.value })
                  }
                  placeholder="e.g., Battambang"
                  required
                />

                <label>Street / House No. *</label>
                <input
                  value={addrForm.street}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, street: e.target.value })
                  }
                  placeholder="Street, village, commune..."
                  required
                />

                <label>Province (Optional)</label>
                <input
                  value={addrForm.province}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, province: e.target.value })
                  }
                  placeholder="e.g., Battambang"
                />

                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(addrForm.isDefault)}
                    onChange={(e) =>
                      setAddrForm({
                        ...addrForm,
                        isDefault: e.target.checked,
                      })
                    }
                  />
                  Set as default address
                </label>

                <button
                  type="submit"
                  className="btn-prof-primary"
                  disabled={saveAddress.isPending}
                >
                  {saveAddress.isPending
                    ? "Saving…"
                    : editingAddrId
                    ? "Update Address"
                    : "Save Address"}
                </button>
              </form>
            )}

            {addresses.length === 0 ? (
              <p>
                No saved addresses yet. Add one to keep your delivery details
                saved with your profile.
              </p>
            ) : (
              <div className="addr-list">
                {addresses.map((addr) => (
                  <div
                    key={addr._id}
                    className={`addr-item ${addr.isDefault ? "default" : ""}`}
                  >
                    <div className="addr-item-head">
                      <strong>{addr.label}</strong>
                      {addr.isDefault && (
                        <span className="addr-default-badge">Default</span>
                      )}
                    </div>
                    <p>
                      {addr.recipientName} · {addr.phone}
                    </p>
                    <p>
                      {addr.street}, {addr.city}
                      {addr.province ? `, ${addr.province}` : ""}
                    </p>
                    <div className="addr-item-actions">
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
                        onClick={() => openEditAddress(addr)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          if (window.confirm("Delete this address?")) {
                            removeAddress.mutate(addr._id);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}