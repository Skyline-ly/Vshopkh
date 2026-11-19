import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createProduct,
  getProduct,
  updateVariations,
  generateVariants,
  saveVariants,
  submitProduct,
  getProductTypes,
  getProductTypeById,
} from "../../api/apiendpoint";

const CreateProductWizard = () => {
  const { productId } = useParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [product, setProduct] = useState(null);
  const [types, setTypes] = useState([]);
  const [form, setForm] = useState({
    name: "",
    description: "",
    productType: "",
  });
  const [options, setOptions] = useState([]);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getProductTypes({ isActive: true })
      .then((res) => setTypes(res.data.data || []))
      .catch((err) => console.error("Failed to load product types", err));
  }, []);

  useEffect(() => {
    if (!productId) return;

    const loadProduct = async () => {
      try {
        setLoading(true);
        const res = await getProduct(productId);
        const p = res.data.product;
        setProduct(p);

        setForm({
          name: p.name || "",
          description: p.description || "",
          productType: p.productType?._id || p.productType || "",
        });

        if (p.options && p.options.length > 0) {
          setOptions(
            p.options.map((o) => ({
              attribute: o.attribute?._id || o.attribute,
              name: o.attribute?.name || "Attribute",
              values: (o.values || []).map((v, idx) => ({
                value: v.value || "",
                image: v.image,
                sortOrder: v.sortOrder ?? idx,
              })),
            }))
          );

          if (p.variants && p.variants.length > 0) {
            setVariants(
              p.variants.map((v) => ({
                ...v,
                selected: true,
                sku: v.sku || "",
                price: v.price ?? "",
                stock: v.stock ?? "",
              }))
            );
            setStep(3);
          } else {
            setStep(2);
          }
        } else {
       
          const typeId = p.productType?._id || p.productType;
          if (typeId) {
            const typeRes = await getProductTypeById(typeId);
            const typeDoc = typeRes.data.data || typeRes.data;
            const variantAttrs = (typeDoc.attributes || []).filter(
              (a) => a.isVariant
            );

            setOptions(
              variantAttrs.map((a) => ({
                attribute: a.attribute?._id || a.attribute,
                name: a.attribute?.name || "Attribute",
                values: [{ value: "", sortOrder: 0 }],
              }))
            );
          }
          setStep(2);
        }
      } catch (err) {
        console.error(err);
        alert(err.response?.data?.message || "Failed to load product");
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [productId]);

  const handleStep1 = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.productType) {
      return alert("Name and Product Type are required");
    }

    setLoading(true);
    try {
      const res = await createProduct(form);
      const newProduct = res.data.product;
      const newId = newProduct._id;

     
      navigate(`/seller/products/${newId}/create`, { replace: true });
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to create product");
      setLoading(false);
    }
  };

  const handleStep2 = async () => {
    for (const opt of options) {
      if (!opt.values.length || opt.values.some((v) => !v.value?.trim())) {
        return alert(`Please fill all values for "${opt.name}"`);
      }
    }

    setLoading(true);
    const fd = new FormData();

    const cleanOptions = options.map((o) => ({
      attribute: o.attribute,
      values: o.values.map((v, i) => ({
        value: v.value.trim(),
        sortOrder: i,
      })),
    }));

    fd.append("options", JSON.stringify(cleanOptions));

    options.forEach((opt) => {
      opt.values.forEach((v, i) => {
        if (v.file) {
          fd.append(`image_${opt.attribute}_${i}`, v.file);
        }
      });
    });

    try {
      const id = product?._id || productId;
      await updateVariations(id, fd);

      const gen = await generateVariants(id);
      const generated = (gen.data.data || []).map((v) => ({
        ...v,
        selected: true,
        sku: v.sku || "",
        price: v.price ?? "",
        stock: v.stock ?? "",
      }));

      setVariants(generated);
      setStep(3);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to save options");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    const selectedVariants = variants.filter((v) => v.selected);
    if (selectedVariants.length === 0) {
      return alert("Please select at least one variant");
    }

    setLoading(true);
    try {
      await saveVariants(product?._id || productId, {
        variants: selectedVariants,
      });
      alert("Draft saved successfully!");
      navigate("/seller/products");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save draft");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    const selectedVariants = variants.filter((v) => v.selected);
    if (selectedVariants.length === 0) {
      return alert("Please select at least one variant");
    }

    const invalid = selectedVariants.find(
      (v) => !v.price || Number(v.price) <= 0
    );
    if (invalid) {
      return alert("All selected variants must have a valid price > 0");
    }

    setLoading(true);
    try {
      const id = product?._id || productId;
      await saveVariants(id, { variants: selectedVariants });
      await submitProduct(id);
      alert("Product submitted for approval!");
      navigate("/seller/products");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit product");
    } finally {
      setLoading(false);
    }
  };

  if (loading && !product && productId) {
    return (
      <div style={{ padding: "3rem", textAlign: "center" }}>
        Loading product...
      </div>
    );
  }

  return (
    <div style={{ padding: "2rem", maxWidth: 1100, margin: "0 auto" }}>
      <h1 style={{ marginBottom: 8 }}>Create Product</h1>

      <div
        style={{
          display: "flex",
          gap: 32,
          marginBottom: 32,
          fontWeight: 600,
          fontSize: 15,
        }}
      >
        <span style={{ color: step === 1 ? "#2563eb" : "#94a3b8" }}>
          {step === 1 ? "●" : "○"} 1. Basic Info
        </span>
        <span style={{ color: step === 2 ? "#2563eb" : "#94a3b8" }}>
          {step === 2 ? "●" : "○"} 2. Options
        </span>
        <span style={{ color: step === 3 ? "#2563eb" : "#94a3b8" }}>
          {step === 3 ? "●" : "○"} 3. Variants
        </span>
      </div>

      {step === 1 && (
        <form onSubmit={handleStep1} style={card}>
          <div style={{ marginBottom: 20 }}>
            <label style={label}>Product Name *</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              placeholder="e.g. iPhone 15 Pro Max"
              style={{ ...input, width: "100%" }}
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={label}>Description</label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={4}
              placeholder="Write a short description..."
              style={{ ...input, width: "100%", resize: "vertical" }}
            />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={label}>Product Type *</label>
            <select
              value={form.productType}
              onChange={(e) =>
                setForm({ ...form, productType: e.target.value })
              }
              required
              style={{ ...input, width: "100%" }}
            >
              <option value="">Select Product Type</option>
              {types.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={loading} style={btnPrimary}>
            {loading ? "Creating..." : "Next: Add Options →"}
          </button>
        </form>
      )}

      {step === 2 && (
        <div style={card}>
          {options.length === 0 ? (
            <p style={{ color: "#64748b" }}>
              No variant attributes found for this product type.
              <br />
              Please add attributes marked as "Variant" in the Product Type.
            </p>
          ) : (
            options.map((opt, oi) => (
              <div
                key={opt.attribute || oi}
                style={{
                  marginBottom: 28,
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: 20,
                  background: "#fff",
                }}
              >
                <h3 style={{ marginTop: 0, marginBottom: 16 }}>
                  {opt.name}{" "}
                  <span
                    style={{
                      fontSize: 13,
                      color: "#64748b",
                      fontWeight: 400,
                    }}
                  >
                    (Variant)
                  </span>
                </h3>

                {opt.values.map((v, vi) => (
                  <div
                    key={vi}
                    style={{
                      display: "flex",
                      gap: 12,
                      marginBottom: 10,
                      alignItems: "center",
                    }}
                  >
                    <input
                      placeholder={`Enter ${opt.name} value`}
                      value={v.value}
                      onChange={(e) => {
                        const next = [...options];
                        next[oi].values[vi].value = e.target.value;
                        setOptions(next);
                      }}
                      style={{ ...input, flex: 1 }}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const next = [...options];
                        next[oi].values[vi].file = e.target.files[0];
                        setOptions(next);
                      }}
                    />
                    {opt.values.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...options];
                          next[oi].values.splice(vi, 1);
                          setOptions(next);
                        }}
                        style={{ ...btnSmall, background: "#ef4444" }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const next = [...options];
                    next[oi].values.push({
                      value: "",
                      sortOrder: next[oi].values.length,
                    });
                    setOptions(next);
                  }}
                  style={btnSecondary}
                >
                  + Add {opt.name}
                </button>
              </div>
            ))
          )}

          <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
            <button
              onClick={() => setStep(1)}
              style={btnSecondary}
              disabled={loading}
            >
              ← Back
            </button>
            <button
              onClick={handleStep2}
              disabled={loading || options.length === 0}
              style={btnPrimary}
            >
              {loading ? "Saving..." : "Next: Generate Variants →"}
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div style={card}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <p style={{ margin: 0, fontWeight: 500 }}>
              Set Price & Stock for each combination
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) =>
                    prev.map((v) => ({ ...v, selected: true }))
                  )
                }
                style={btnSecondary}
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) =>
                    prev.map((v) => ({ ...v, selected: false }))
                  )
                }
                style={btnSecondary}
              >
                Deselect All
              </button>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={table}>
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input
                      type="checkbox"
                      checked={
                        variants.length > 0 &&
                        variants.every((v) => v.selected)
                      }
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setVariants((prev) =>
                          prev.map((v) => ({ ...v, selected: checked }))
                        );
                      }}
                    />
                  </th>
                  {options.map((o) => (
                    <th key={o.attribute}>{o.name}</th>
                  ))}
                  <th>SKU</th>
                  <th>Price</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v, i) => (
                  <tr
                    key={i}
                    style={{
                      background: v.selected ? "#f0fdf4" : "#f8fafc",
                      opacity: v.selected ? 1 : 0.65,
                    }}
                  >
                    <td>
                      <input
                        type="checkbox"
                        checked={!!v.selected}
                        onChange={(e) => {
                          const next = [...variants];
                          next[i].selected = e.target.checked;
                          setVariants(next);
                        }}
                      />
                    </td>

                    {(v.combination || []).map((c, ci) => (
                      <td key={ci}>{c.value}</td>
                    ))}

                    <td>
                      <input
                        value={v.sku || ""}
                        onChange={(e) => {
                          const next = [...variants];
                          next[i].sku = e.target.value;
                          setVariants(next);
                        }}
                        style={{ width: 120 }}
                        disabled={!v.selected}
                        placeholder="SKU"
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={v.price ?? ""}
                        onChange={(e) => {
                          const next = [...variants];
                          next[i].price = e.target.value;
                          setVariants(next);
                        }}
                        style={{ width: 90 }}
                        disabled={!v.selected}
                        placeholder="0"
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={v.stock ?? ""}
                        onChange={(e) => {
                          const next = [...variants];
                          next[i].stock = e.target.value;
                          setVariants(next);
                        }}
                        style={{ width: 80 }}
                        disabled={!v.selected}
                        placeholder="0"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 12, color: "#64748b", fontSize: 14 }}>
            Selected:{" "}
            <strong>{variants.filter((v) => v.selected).length}</strong> /{" "}
            {variants.length} combinations
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
            <button onClick={() => setStep(2)} style={btnSecondary}>
              ← Back
            </button>
            <button
              onClick={handleSaveDraft}
              disabled={loading}
              style={btnSecondary}
            >
              Save Draft
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              style={btnPrimary}
            >
              {loading ? "Submitting..." : "Submit for Approval"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const card = {
  background: "#f8fafc",
  padding: 28,
  borderRadius: 10,
  border: "1px solid #e2e8f0",
};

const label = {
  display: "block",
  marginBottom: 6,
  fontWeight: 500,
  fontSize: 14,
};

const input = {
  padding: "9px 12px",
  borderRadius: 6,
  border: "1px solid #cbd5e1",
  fontSize: 14,
};

const btnPrimary = {
  padding: "10px 22px",
  background: "#2563eb",
  color: "#fff",
  border: "none",
  borderRadius: 6,
  cursor: "pointer",
  fontWeight: 600,
  fontSize: 14,
};

const btnSecondary = {
  padding: "10px 18px",
  background: "#64748b",
  color: "#fff",
  border: "none",
  borderRadius: 6,
  cursor: "pointer",
  fontSize: 14,
};

const btnSmall = {
  padding: "6px 12px",
  background: "#3b82f6",
  color: "#fff",
  border: "none",
  borderRadius: 4,
  cursor: "pointer",
  fontSize: 13,
};

const table = {
  width: "100%",
  borderCollapse: "collapse",
  background: "#fff",
  fontSize: 14,
};

export default CreateProductWizard;