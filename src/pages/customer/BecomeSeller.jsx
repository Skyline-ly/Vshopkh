import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";

export default function BecomeSeller() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [reportFile, setReportFile] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  // Fetch Admin-uploaded form template
  const { data: tplRes } = useQuery({
    queryKey: ["seller-template"],
    queryFn: () => api.get("/user/seller-template").then((r) => r.data),
  });
  const activeTemplate = tplRes?.data;

  // Fetch user profile to check sellerStatus
  const { data: profileRes } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.get("/user/me").then((r) => r.data),
  });
  const user = profileRes?.data;

  const applyMut = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("businessName", businessName.trim());
      fd.append("businessAddress", businessAddress.trim());
      fd.append("businessPhone", businessPhone.trim());
      fd.append("bankName", bankName.trim());
      fd.append("accountNumber", accountNumber.trim());
      fd.append("accountName", accountName.trim());
      fd.append("report", reportFile);

      return api
        .post("/user/sellerApply", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        })
        .then((r) => r.data);
    },
    onSuccess: () => {
      setErrMsg("");
      qc.invalidateQueries({ queryKey: ["my-profile"] });
      navigate("/profile");
    },
    onError: (e) => {
      setErrMsg(e.response?.data?.message || "Failed to submit application");
    },
  });

  if (user?.sellerStatus === "pending") {
    return (
      <div
        style={{
          maxWidth: 640,
          margin: "32px auto",
          padding: 24,
          background: "#fef3c7",
          borderRadius: 12,
          color: "#92400e",
        }}
      >
        <h2>Application Under Review</h2>
        <p>
          Your seller application has been submitted and is waiting for Admin
          approval.
        </p>
      </div>
    );
  }

  if (user?.role === "seller" && user?.sellerStatus === "approved") {
    return (
      <div
        style={{
          maxWidth: 640,
          margin: "32px auto",
          padding: 24,
          background: "#dcfce7",
          borderRadius: 12,
          color: "#166534",
        }}
      >
        <h2>You are an Approved Seller!</h2>
        <p>Go to your Seller Dashboard to start adding products.</p>
      </div>
    );
  }

  const inputStyle = {
    width: "100%",
    padding: "9px 12px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    marginTop: 4,
    marginBottom: 14,
    boxSizing: "border-box",
  };

  return (
    <div
      style={{
        maxWidth: 680,
        margin: "24px auto",
        padding: 20,
        color: "#0f172a",
      }}
    >
      <h1 style={{ marginBottom: 4 }}>Become a Seller</h1>
      <p style={{ color: "#64748b", marginBottom: 18 }}>
        Open your store on our marketplace. Complete your shop details, payout
        bank account, and registration form below.
      </p>

      {/* Step 1: Admin Registration Form Template (if uploaded) */}
      {activeTemplate && (
        <div
          style={{
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            borderRadius: 12,
            padding: 16,
            marginBottom: 20,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 14,
          }}
        >
          <div>
            <strong style={{ color: "#1e3a8a" }}>
              Step 1: {activeTemplate.title}
            </strong>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#334155" }}>
              {activeTemplate.description}
            </p>
          </div>

          <a
            href={activeTemplate.report?.url}
            target="_blank"
            rel="noreferrer"
            download
            style={{
              background: "#2563eb",
              color: "#fff",
              padding: "9px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            View / Download Form
          </a>
        </div>
      )}

      {errMsg && (
        <div
          style={{
            background: "#fee2e2",
            color: "#b91c1c",
            padding: "10px 14px",
            borderRadius: 8,
            marginBottom: 16,
            fontWeight: 600,
          }}
        >
          {errMsg}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyMut.mutate();
        }}
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 20,
        }}
      >
        <h3 style={{ marginTop: 0 }}>Shop Information</h3>

        <label>Shop / Business Name *</label>
        <input
          style={inputStyle}
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="e.g., Phnom Penh Tech Store"
          required
        />

        <label>Shop Address *</label>
        <input
          style={inputStyle}
          value={businessAddress}
          onChange={(e) => setBusinessAddress(e.target.value)}
          placeholder="e.g., Chroy Changvar, Phnom Penh"
          required
        />

        <label>Business Phone *</label>
        <input
          style={inputStyle}
          value={businessPhone}
          onChange={(e) => setBusinessPhone(e.target.value)}
          placeholder="e.g., 012 345 678"
          required
        />

        <h3 style={{ marginTop: 8 }}>Payout Bank Account (For Order Settlements)</h3>

        <label>Bank Name *</label>
        <select
          style={inputStyle}
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          required
        >
          <option value="">Select your bank…</option>
          <option value="ABA Bank">ABA Bank</option>
          <option value="ACLEDA Bank">ACLEDA Bank</option>
          <option value="Wing Bank">Wing Bank</option>
          <option value="Canadia Bank">Canadia Bank</option>
          <option value="Bakong Wallet">Bakong Wallet</option>
        </select>

        <label>Bank Account Number / Bakong ID *</label>
        <input
          style={inputStyle}
          value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value)}
          placeholder="e.g., 001 234 567"
          required
        />

        <label>Account Holder Name *</label>
        <input
          style={inputStyle}
          value={accountName}
          onChange={(e) => setAccountName(e.target.value)}
          placeholder="e.g., SOKHA CHAN"
          required
        />

        <h3>Completed Registration Form / Document *</h3>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setReportFile(e.target.files?.[0] || null)}
          required
          style={{ marginBottom: 18 }}
        />

        <button
          type="submit"
          disabled={applyMut.isPending}
          style={{
            width: "100%",
            background: "#10b981",
            color: "#ffffff",
            border: "none",
            padding: "11px 16px",
            borderRadius: 8,
            fontWeight: 700,
            fontSize: 15,
            cursor: "pointer",
          }}
        >
          {applyMut.isPending
            ? "Submitting Application..."
            : "Submit Seller Application"}
        </button>
      </form>
    </div>
  );
}
