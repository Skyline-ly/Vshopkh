import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../../api/axios";
import { createProduct } from "../../api/product";


export default function ProductCreate() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [productType, setProductType] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data: types } = useQuery({
    queryKey: ["product-types"],
    queryFn: () =>
      api.get("/product-type", { params: { limit: 100 } }).then((r) => r.data),
  });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await createProduct({ name, description, productType });
      nav(`/seller/products/${res.data.product._id}?step=1`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create product");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="prod-page" style={{ maxWidth: 560 }}>
      <div className="prod-header">
        <h1>New product</h1>
        <Link className="btn" to="/seller/products">
          ← Back
        </Link>
      </div>

      <form className="prod-card prod-form" onSubmit={onSubmit}>
        <label>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} required />

        <label>Product type</label>
        <select
          value={productType}
          onChange={(e) => setProductType(e.target.value)}
          required
        >
          <option value="">Select…</option>
          {(types?.data || []).map((t) => (
            <option key={t._id} value={t._id}>
              {t.name} {t.category?.name ? `(${t.category.name})` : ""}
            </option>
          ))}
        </select>

        <label>Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
        />

        {error && <p className="msg-danger">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? "Creating…" : "Create draft"}
        </button>
      </form>
    </div>
  );
}
