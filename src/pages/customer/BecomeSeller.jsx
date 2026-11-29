import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";

export default function BecomeSeller() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessProvince, setBusinessProvince] = useState("");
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
      fd.append("businessProvince", businessProvince.trim());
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
      <div className="customer-seller-status customer-seller-status--pending">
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
      <div className="customer-seller-status customer-seller-status--approved">
        <h2>You are an Approved Seller!</h2>
        <p>Go to your Seller Dashboard to start adding products.</p>
      </div>
    );
  }

  return (
    <div className="customer-seller-page">
      <div className="customer-seller-header">
        <h1>Become a Seller</h1>
        <p>
        Open your store on our marketplace. Complete your shop details, payout
        bank account, and registration form below.
        </p>
      </div>

      {/* Step 1: Admin Registration Form Template (if uploaded) */}
      {activeTemplate && (
        <div className="customer-seller-template">
          <div>
            <strong>Step 1: {activeTemplate.title}</strong>
            <p>
              {activeTemplate.description}
            </p>
          </div>

          <a
            href={activeTemplate.report?.url}
            target="_blank"
            rel="noreferrer"
            download
            className="customer-seller-download"
          >
            View / Download Form
          </a>
        </div>
      )}

      {errMsg && (
        <div className="customer-seller-error">
          {errMsg}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyMut.mutate();
        }}
        className="customer-seller-form"
      >
        <h3>Shop Information</h3>

        <label>Shop / Business Name *</label>
        <input
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="e.g., Phnom Penh Tech Store"
          required
        />

        <label>Shop Address *</label>
        <input
          value={businessAddress}
          onChange={(e) => setBusinessAddress(e.target.value)}
          placeholder="e.g., Chroy Changvar, Phnom Penh"
          required
        />

        <label>Province *</label>
        <input
          value={businessProvince}
          onChange={(e) => setBusinessProvince(e.target.value)}
          placeholder="e.g., Kandal"
          required
        />

        <label>Business Phone *</label>
        <input
          value={businessPhone}
          onChange={(e) => setBusinessPhone(e.target.value)}
          placeholder="e.g., 012 345 678"
          required
        />

        <h3 style={{ marginTop: 8 }}>Payout Bank Account (For Order Settlements)</h3>

        <label>Bank Name *</label>
        <select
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
          value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value)}
          placeholder="e.g., 001 234 567"
          required
        />

        <label>Account Holder Name *</label>
        <input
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
        />

        <button
          type="submit"
          disabled={applyMut.isPending}
          className="customer-seller-submit"
        >
          {applyMut.isPending
            ? "Submitting Application..."
            : "Submit Seller Application"}
        </button>
      </form>
    </div>
  );
}
