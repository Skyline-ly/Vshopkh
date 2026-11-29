import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import api from "../../api/axios";
import "../../styles/sellerFlow.css";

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

  return (
    <div className="seller-product-create">
      <header className="seller-product-create__header">
        <h1>Create New Product</h1>
        <p>
          Step 1: Select Category → Step 2: Select Product Type → Step 3: Select
          Brand &amp; fill in specifications.
        </p>
      </header>

      {errMsg && (
        <div className="seller-product-create__error" role="alert">
          {errMsg}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMut.mutate();
        }}
        className="seller-product-create__form"
      >
        <div className="seller-product-create__grid">
          {/* 1. Category */}
          <div className="seller-product-create__field">
            <label htmlFor="seller-product-category">1. Category *</label>
            <select
              id="seller-product-category"
              className="seller-product-create__control"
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
          <div className="seller-product-create__field">
            <label htmlFor="seller-product-type">2. Product Type *</label>
            <select
              id="seller-product-type"
              className="seller-product-create__control"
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
          <div className="seller-product-create__field">
            <label htmlFor="seller-product-brand">3. Brand *</label>
            <select
              id="seller-product-brand"
              className="seller-product-create__control"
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
          <section className="seller-product-create__specifications">
            <h2>
              Brand Specifications (Read-Only Info for Customers)
            </h2>
            {specifications.map((spec, idx) => (
              <div key={idx} className="seller-product-create__spec-row">
                <strong>{spec.label}</strong>
                <input
                  className="seller-product-create__control"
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
          </section>
        )}

        <label htmlFor="seller-product-title">Product Title *</label>
        <input
          id="seller-product-title"
          className="seller-product-create__control"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Apple iPhone 15 Pro Max"
          required
        />

        <label htmlFor="seller-product-description">Description</label>
        <textarea
          id="seller-product-description"
          rows={4}
          className="seller-product-create__control"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your product condition, warranty, and key features..."
        />

        <button
          type="submit"
          disabled={createMut.isPending}
          className="seller-product-create__submit"
        >
          {createMut.isPending
            ? "Creating Draft..."
            : "Save & Continue to Variants →"}
        </button>
      </form>
    </div>
  );
}
