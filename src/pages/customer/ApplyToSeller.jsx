import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { applyToSeller } from "../../api/apiendpoint";

export const ApplyToSeller = () => {
    const navigate=useNavigate()
    const [form, setForm] = useState({
    businessName: "",
    businessAddress: "",
    businessPhone: "",
  });
  const [report,setReport]=useState(null)
  const [loarding,setLoarding]=useState(false)
  const [error,setError]=useState("")
  const [success,setSuccess]=useState("")

   const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!report) {
      setError("Please upload your business report.");
      return;
    }

    const formData = new FormData();
    formData.append("businessName", form.businessName);
    formData.append("businessAddress", form.businessAddress);
    formData.append("businessPhone", form.businessPhone);
    formData.append("report", report);

    try {
      setLoarding(true);

      const res = await applyToSeller(formData);

      setSuccess(res.data.message || "Application submitted successfully!");

      setTimeout(() => navigate("/profile"), 1200);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to submit application."
      );
    } finally {
      setLoarding(false);
    }
  };



  return (
    <div style={container}>
      <h2>Apply to Become a Seller</h2>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}

      <form onSubmit={handleSubmit} style={formStyle}>
        <label>Business Name</label>
        <input
          name="businessName"
          value={form.businessName}
          onChange={handleChange}
          required
        />

        <label>Business Address</label>
        <textarea
          name="businessAddress"
          value={form.businessAddress}
          onChange={handleChange}
          required
        />

        <label>Business Phone</label>
        <input
          name="businessPhone"
          type="tel"
          value={form.businessPhone}
          onChange={handleChange}
          required
        />

        <label>Business Report Image</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setReport(e.target.files[0] || null)}
          required
        />

        {report && <p>Selected: {report.name}</p>}

        <button type="submit" disabled={loarding}>
          {loarding ? "Submitting..." : "Submit Application"}
        </button>
      </form>
    </div>
  );
};

const container = {
  maxWidth: "500px",
  margin: "40px auto",
  padding: "25px",
  border: "1px solid #ddd",
  borderRadius: "10px",
};

const formStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "12px",
};

