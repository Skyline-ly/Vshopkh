import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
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

function SellerLocationForm({ application }) {
  const qc = useQueryClient();
  const [businessAddress, setBusinessAddress] = useState(
    application.businessAddress || ""
  );
  const [businessProvince, setBusinessProvince] = useState(
    application.businessProvince || ""
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const saveLocation = useMutation({
    mutationFn: () =>
      api
        .patch("/user/me/seller-location", {
          businessAddress,
          businessProvince,
        })
        .then((response) => response.data),
    onSuccess: (res) => {
      setError("");
      setMessage(res.message || "Shop location updated");
      qc.invalidateQueries({ queryKey: ["my-seller-application"] });
    },
    onError: (err) => {
      setMessage("");
      setError(
        err.response?.data?.message || "Failed to update shop location"
      );
    },
  });

  return (
    <form
      className="prof-form"
      onSubmit={(event) => {
        event.preventDefault();
        setError("");
        setMessage("");
        saveLocation.mutate();
      }}
    >
      <label>Shop Address *</label>
      <input
        value={businessAddress}
        onChange={(event) => setBusinessAddress(event.target.value)}
        placeholder="Street, village, or area"
        required
      />

      <label>Province *</label>
      <input
        value={businessProvince}
        onChange={(event) => setBusinessProvince(event.target.value)}
        placeholder="e.g., Kandal"
        required
      />

      <button
        type="submit"
        className="btn-prof-primary"
        disabled={saveLocation.isPending}
      >
        {saveLocation.isPending ? "Saving…" : "Save Shop Location"}
      </button>
      {error && <div className="prof-error">{error}</div>}
      {message && <p className="prof-ok">{message}</p>}
    </form>
  );
}

export default function ProfilePage() {
  const qc = useQueryClient();
  const location = useLocation();

  const { data, isLoading } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.get("/user/me").then((r) => r.data),
  });

  const user = data?.data;

  const {
    data: sellerApplicationRes,
    isLoading: sellerApplicationLoading,
    error: sellerApplicationError,
  } = useQuery({
    queryKey: ["my-seller-application"],
    queryFn: () =>
      api.get("/user/me/seller-application").then((response) => response.data),
    enabled: user?.role === "seller",
  });

  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [profileMsg, setProfileMsg] = useState("");
  const [isAvatarPreviewOpen, setIsAvatarPreviewOpen] = useState(false);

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

  useEffect(() => {
    if (location.hash !== "#personal-information" || !user) return;

    document
      .getElementById("personal-information")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash, user]);

  useEffect(() => {
    if (!isAvatarPreviewOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsAvatarPreviewOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAvatarPreviewOpen]);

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

  const fallbackAvatarSrc = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    user.username || "User"
  )}&background=2563eb&color=fff`;
  const avatarSrc = user.avatar?.url || fallbackAvatarSrc;

  return (
    <div className={`prof-page${isCustomer ? " customer-profile-page" : ""}`}>
      <h1>
        {isCustomer
          ? "Account Settings"
          : `${user.role === "admin" ? "Admin" : "Seller"} Account Settings`}
      </h1>

      {errMsg && <div className="prof-error">{errMsg}</div>}

      {isAvatarPreviewOpen && user.avatar?.url && (
        <div
          className="profile-photo-preview-backdrop"
          onClick={() => setIsAvatarPreviewOpen(false)}
        >
          <section
            className="profile-photo-preview"
            role="dialog"
            aria-modal="true"
            aria-label={`${user.username}'s profile photo`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="profile-photo-preview-close"
              onClick={() => setIsAvatarPreviewOpen(false)}
              aria-label="Close photo preview"
            >
              ×
            </button>
            <img src={avatarSrc} alt={`${user.username}'s profile`} />
            <strong>{user.username}</strong>
          </section>
        </div>
      )}

      <div
        className="prof-grid"
        style={
          isCustomer
            ? {
                gridTemplateColumns: "minmax(0, 1fr)",
                maxWidth: 900,
              margin: 0,
              }
            : {
                gridTemplateColumns: "1fr",
                maxWidth: user.role === "seller" ? 760 : 560,
              }
        }
      >

        <div style={{ display: "grid", gap: 18, alignContent: "start" }}>
          <div className="prof-card" id="personal-information">
            <h3>Personal Information</h3>

            <div className="profile-avatar-section">
              <img
                src={avatarSrc}
                alt={user.username}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = fallbackAvatarSrc;
                }}
                className="profile-avatar-image"
              />
              <div className="profile-avatar-controls">
                <label
                  className="profile-avatar-upload"
                  htmlFor="profile-avatar-input"
                >
                  <span className="profile-avatar-upload__button">
                    {avatarFile ? "Change photo" : "Choose photo"}
                  </span>
                  {avatarFile && (
                    <span className="profile-avatar-upload__filename">
                      {avatarFile.name}
                    </span>
                  )}
                  <input
                    id="profile-avatar-input"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                    className="profile-avatar-upload__input"
                  />
                </label>
                {(user.avatar?.url || avatarFile) && (
                  <div className="profile-avatar-actions">
                    {user.avatar?.url && (
                      <button
                        type="button"
                        className="btn-prof-primary profile-photo-view"
                        onClick={() => setIsAvatarPreviewOpen(true)}
                      >
                        View photo
                      </button>
                    )}
                    {avatarFile && (
                      <button
                        type="button"
                        className="btn-prof-primary profile-photo-save"
                        disabled={uploadAvatar.isPending}
                        onClick={() => uploadAvatar.mutate()}
                      >
                        {uploadAvatar.isPending ? "Uploading…" : "Save Photo"}
                      </button>
                    )}
                  </div>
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

          {isCustomer && (
            <div className="prof-card">
              <h3>Become a Seller</h3>
              {user.sellerStatus === "pending" && (
                <p role="status">
                  Your seller application is waiting for administrator review.
                </p>
              )}
              <Link
                to="/become-seller"
                className="btn-prof-primary customer-profile-become-seller-link"
              >
                {user.sellerStatus === "pending"
                  ? "View Application Status"
                  : "Apply to Become a Seller"}
              </Link>
            </div>
          )}

          {user.role === "seller" && (
            <div className="prof-card">
              <h3>Shop Address &amp; Province</h3>
              {sellerApplicationLoading ? (
                <p>Loading shop location…</p>
              ) : sellerApplicationError ? (
                <div className="prof-error">
                  {sellerApplicationError.response?.data?.message ||
                    "Could not load shop location"}
                </div>
              ) : (
                sellerApplicationRes?.data && (
                  <SellerLocationForm application={sellerApplicationRes.data} />
                )
              )}
            </div>
          )}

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

                <label>Address *</label>
                <input
                  value={addrForm.street}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, street: e.target.value })
                  }
                  placeholder="House number, street, village..."
                  required
                />

                <label>Province *</label>
                <input
                  value={addrForm.province}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, province: e.target.value })
                  }
                  placeholder="e.g., Battambang"
                  required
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
                      {addr.street}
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