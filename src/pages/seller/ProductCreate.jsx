import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import api from "../../api/axios";

export default function ProductCreate() {
  const navigate = useNavigate();

  const [categoryId, setCategoryId] = useState("");
  const [productTypeId, setProductTypeId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [specifications, setSpecifications] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errMsg, setErrMsg] = useState("");

  // 1. Fetch Categories
  const { data: catRes } = useQuery({
    queryKey: ["public-categories"],
    queryFn: () =>
      api
        .get("/category/getAllCategory", { params: { limit: 100 } })
        .then((r) => r.data),
  });

  // 2. Fetch Product Types (only after Category is selected)
  const { data: ptRes } = useQuery({
    queryKey: ["public-product-types", categoryId],
    queryFn: () =>
      api
        .get("/product-type", {
          params: { category: categoryId, limit: 100 },
        })
        .then((r) => r.data),
    enabled: Boolean(categoryId),
  });

  // 3. Fetch Brands (only after Product Type is selected)
  const { data: brandsRes } = useQuery({
    queryKey: ["public-brands", productTypeId],
    queryFn: () =>
      api
        .get("/brand/public", {
          params: { productType: productTypeId },
        })
        .then((r) => r.data),
    enabled: Boolean(productTypeId),
  });

  const categories = catRes?.data || [];
  const productTypes = Array.isArray(ptRes?.data)
    ? ptRes.data
    : ptRes?.data?.productTypes || [];
  const brands = brandsRes?.data || [];

  const handleCategoryChange = (nextCatId) => {
    setCategoryId(nextCatId);
    setProductTypeId("");
    setBrandId("");
    setSpecifications([]);
  };

  const handleProductTypeChange = (nextPtId) => {
    setProductTypeId(nextPtId);
    setBrandId("");
    setSpecifications([]);
  };

  const handleBrandChange = (nextBrandId) => {
    setBrandId(nextBrandId);
    const chosen = brands.find((b) => b._id === nextBrandId);
    if (chosen?.specFields?.length) {
      setSpecifications(
        chosen.specFields.map((label) => ({ label, value: "" }))
      );
    } else {
      setSpecifications([]);
    }
  };

  const createMut = useMutation({
    mutationFn: () =>
      api
        .post("/product/create", {
          name: name.trim(),
          description: description.trim(),
          category: categoryId,
          productType: productTypeId,
          brand: brandId,
          specifications,
        })
        .then((r) => r.data),
    onSuccess: (res) => {
      const newId = res?.data?.product?._id || res?.data?._id;
      if (newId) {
        navigate(`/seller/products/${newId}`);
      } else {
        navigate("/seller/products");
      }
    },
    onError: (e) =>
      setErrMsg(e.response?.data?.message || "Failed to create product"),
  });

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
    <div style={{ maxWidth: 740, margin: "20px auto", padding: 20, color: "#0f172a" }}>
      <h1 style={{ marginTop: 0 }}>Create New Product</h1>
      <p style={{ color: "#64748b", marginBottom: 18 }}>
        Step 1: Select Category → Step 2: Select Product Type → Step 3: Select Brand &amp; fill in specifications.
      </p>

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
          createMut.mutate();
        }}
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 20,
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
          {/* 1. Category */}
          <div>
            <label>1. Category *</label>
            <select
              style={inputStyle}
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              required
            >
              <option value="">-- Select Category --</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Product Type */}
          <div>
            <label>2. Product Type *</label>
            <select
              style={inputStyle}
              value={productTypeId}
              onChange={(e) => handleProductTypeChange(e.target.value)}
              disabled={!categoryId}
              required
            >
              <option value="">
                {categoryId ? "-- Select Product Type --" : "Select Category first"}
              </option>
              {productTypes.map((pt) => (
                <option key={pt._id} value={pt._id}>
                  {pt.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Brand */}
          <div>
            <label>3. Brand *</label>
            <select
              style={inputStyle}
              value={brandId}
              onChange={(e) => handleBrandChange(e.target.value)}
              disabled={!productTypeId}
              required
            >
              <option value="">
                {productTypeId ? "-- Select Brand --" : "Select Type first"}
              </option>
              {brands.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Auto-Loaded Brand Specification Fields */}
        {specifications.length > 0 && (
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 14,
              marginBottom: 16,
            }}
          >
            <h4 style={{ margin: "0 0 10px" }}>
              Brand Specifications (Read-Only Info for Customers)
            </h4>
            {specifications.map((spec, idx) => (
              <div
                key={idx}
                style={{
                  display: "grid",
                  gridTemplateColumns: "180px 1fr",
                  gap: 10,
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <strong style={{ fontSize: 13 }}>{spec.label}</strong>
                <input
                  style={{ ...inputStyle, marginTop: 0, marginBottom: 0 }}
                  value={spec.value}
                  onChange={(e) => {
                    const copy = [...specifications];
                    copy[idx] = { ...copy[idx], value: e.target.value };
                    setSpecifications(copy);
                  }}
                  placeholder={`Enter ${spec.label}...`}
                  required
                />
              </div>
            ))}
          </div>
        )}

        <label>Product Title *</label>
        <input
          style={inputStyle}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Apple iPhone 15 Pro Max"
          required
        />

        <label>Description</label>
        <textarea
          rows={4}
          style={inputStyle}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your product condition, warranty, and key features..."
        />

        <button
          type="submit"
          disabled={createMut.isPending}
          style={{
            background: "#2563eb",
            color: "#ffffff",
            border: "none",
            padding: "11px 18px",
            borderRadius: 8,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {createMut.isPending
            ? "Creating Draft..."
            : "Save & Continue to Variants →"}
        </button>
      </form>
    </div>
  );
}
