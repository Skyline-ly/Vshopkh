import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createProduct,
  getProduct,
  updateProduct,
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
  const isEdit = Boolean(productId);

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
  const [pageLoading, setPageLoading] = useState(Boolean(productId));
  const [error, setError] = useState("");

  // Load product types
  useEffect(() => {
    getProductTypes({ isActive: true })
      .then((res) => setTypes(res.data.data || []))
      .catch(() => setTypes([]));
  }, []);

  // Load existing product
  useEffect(() => {
    if (!productId) {
      setPageLoading(false);
      return;
    }

    let cancelled = false;

    const loadProduct = async () => {
      setPageLoading(true);
      setError("");
      try {
        const res = await getProduct(productId);
        const p = res.data.product;
        if (cancelled || !p) return;

        setProduct(p);
        setForm({
          name: p.name || "",
          description: p.description || "",
          productType: p.productType?._id || p.productType || "",
        });

        // Map options
        if (p.options?.length) {
          setOptions(
            p.options.map((o) => ({
              attribute: o.attribute?._id || o.attribute,
              name: o.attribute?.name || "Attribute",
              values: (o.values || []).map((v, idx) => ({
                value: v.value || "",
                slug: v.slug,
                image: v.image || null,
                file: null,
                sortOrder: v.sortOrder ?? idx,
              })),
            }))
          );
        } else {
          // No options yet → seed from product type variant attrs
          const typeId = p.productType?._id || p.productType;
          if (typeId) {
            try {
              const typeRes = await getProductTypeById(typeId);
              const typeDoc = typeRes.data.data || typeRes.data;
              const variantAttrs = (typeDoc.attributes || []).filter(
                (a) => a.isVariant
              );
              setOptions(
                variantAttrs.map((a) => ({
                  attribute: a.attribute?._id || a.attribute,
                  name: a.attribute?.name || "Attribute",
                  values: [{ value: "", image: null, file: null, sortOrder: 0 }],
                }))
              );
            } catch {
              setOptions([]);
            }
          }
        }

        // Map variants
        if (p.variants?.length) {
          setVariants(
            p.variants.map((v) => ({
              combination: v.combination || [],
              combinationKey: v.combinationKey,
              selected: true,
              sku: v.sku || "",
              price: v.price ?? "",
              compareAtPrice: v.compareAtPrice ?? "",
              stock: v.stock ?? "",
              image: v.image,
              isActive: v.isActive !== false,
            }))
          );
          setStep(3);
        } else if (p.options?.length) {
          setStep(2);
        } else {
          setStep(1);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load product");
        }
      } finally {
        if (!cancelled) setPageLoading(false);
      }
    };

    loadProduct();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  // ——— Step 1: create or update basic info ———
  const handleStep1 = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.productType) {
      return alert("Name and Product Type are required");
    }

    setLoading(true);
    setError("");
    try {
      if (isEdit) {
        // UPDATE name / description only (type locked)
        await updateProduct(productId, {
          name: form.name.trim(),
          description: form.description.trim(),
        });
        setProduct((prev) =>
          prev
            ? { ...prev, name: form.name.trim(), description: form.description.trim() }
            : prev
        );
        setStep(2);
      } else {
        const res = await createProduct({
          name: form.name.trim(),
          description: form.description.trim(),
          productType: form.productType,
        });
        const newProduct = res.data.product;
        navigate(`/seller/products/${newProduct._id}/create`, { replace: true });
        return; // unmount / reload via productId effect
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to save product");
    } finally {
      setLoading(false);
    }
  };

  // ——— Step 2: options ———
  const handleStep2 = async () => {
    for (const opt of options) {
      if (!opt.values.length || opt.values.some((v) => !v.value?.trim())) {
        return alert(`Please fill all values for "${opt.name}"`);
      }
    }

    setLoading(true);
    setError("");
    const id = product?._id || productId;

    const fd = new FormData();
    const cleanOptions = options.map((o) => ({
      attribute: o.attribute,
      values: o.values.map((v, i) => ({
        value: v.value.trim(),
        sortOrder: i,
        // keep existing image if no new file
        ...(v.image && !v.file ? { image: v.image } : {}),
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
      await updateVariations(id, fd);
      const gen = await generateVariants(id);
      const generated = (gen.data.data || []).map((v) => ({
        ...v,
        selected: true,
        sku: v.sku || "",
        price: v.price ?? "",
        compareAtPrice: v.compareAtPrice ?? "",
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
    if (!selectedVariants.length) {
      return alert("Please select at least one variant");
    }

    setLoading(true);
    try {
      await saveVariants(product?._id || productId, {
        variants: selectedVariants.map(normalizeVariantPayload),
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
    if (!selectedVariants.length) {
      return alert("Please select at least one variant");
    }
    if (selectedVariants.some((v) => !v.price || Number(v.price) <= 0)) {
      return alert("All selected variants must have a valid price > 0");
    }

    setLoading(true);
    try {
      const id = product?._id || productId;
      await saveVariants(id, {
        variants: selectedVariants.map(normalizeVariantPayload),
      });
      await submitProduct(id);
      alert("Product submitted for approval!");
      navigate("/seller/products");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit product");
    } finally {
      setLoading(false);
    }
  };

  const canEditContent =
    !product || ["draft", "rejected"].includes(product.status);

  if (pageLoading) {
    return (
      <div style={{ padding: "3rem", textAlign: "center" }}>
        Loading product...
      </div>
    );
  }

  if (error && isEdit && !product) {
    return (
      <div style={{ padding: "2rem", maxWidth: 600, margin: "0 auto" }}>
        <p style={{ color: "crimson" }}>{error}</p>
        <button type="button" onClick={() => navigate("/seller/products")} style={btnSecondary}>
          ← Back to My Products
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: "2rem", maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ marginBottom: 8 }}>
          {isEdit ? "Edit Product" : "Create Product"}
        </h1>
        {product?.status && (
          <span
            style={{
              padding: "4px 12px",
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 600,
              background:
                product.status === "draft"
                  ? "#e2e8f0"
                  : product.status === "pending"
                  ? "#fef3c7"
                  : product.status === "rejected"
                  ? "#fee2e2"
                  : "#dcfce7",
            }}
          >
            {product.status}
          </span>
        )}
      </div>

      {!canEditContent && (
        <p style={{ color: "#b45309", marginBottom: 16 }}>
          This product is <strong>{product.status}</strong>. Content cannot be
          edited. You can still view options and variants.
        </p>
      )}

      {/* Steps */}
      <div
        style={{
          display: "flex",
          gap: 32,
          marginBottom: 32,
          fontWeight: 600,
          fontSize: 15,
        }}
      >
        {[1, 2, 3].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              if (isEdit && product) setStep(s);
            }}
            style={{
              background: "none",
              border: "none",
              cursor: isEdit ? "pointer" : "default",
              color: step === s ? "#2563eb" : "#94a3b8",
              fontWeight: 600,
              fontSize: 15,
              padding: 0,
            }}
          >
            {step === s ? "●" : "○"}{" "}
            {s === 1 ? "1. Basic Info" : s === 2 ? "2. Options" : "3. Variants"}
          </button>
        ))}
      </div>

      {/* STEP 1 */}
      {step === 1 && (
        <form onSubmit={handleStep1} style={card}>
          <div style={{ marginBottom: 20 }}>
            <label style={label}>Product Name *</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              disabled={!canEditContent}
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
              disabled={!canEditContent}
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
              disabled={isEdit || !canEditContent}
              style={{ ...input, width: "100%" }}
            >
              <option value="">Select Product Type</option>
              {types.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>
            {isEdit && (
              <small style={{ color: "#64748b" }}>
                Product type cannot be changed after creation.
              </small>
            )}
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button
              type="button"
              onClick={() => navigate("/seller/products")}
              style={btnSecondary}
            >
              Cancel
            </button>
            {canEditContent && (
              <button type="submit" disabled={loading} style={btnPrimary}>
                {loading
                  ? "Saving..."
                  : isEdit
                  ? "Save & Continue →"
                  : "Next: Add Options →"}
              </button>
            )}
            {isEdit && !canEditContent && (
              <button
                type="button"
                onClick={() => setStep(2)}
                style={btnPrimary}
              >
                View Options →
              </button>
            )}
          </div>
        </form>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div style={card}>
          {options.length === 0 ? (
            <p style={{ color: "#64748b" }}>
              No variant attributes for this product type.
              <br />
              Mark attributes as “Variant” on the Product Type first.
            </p>
          ) : (
            options.map((opt, oi) => (
              <div
                key={String(opt.attribute) + oi}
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
                  <span style={{ fontSize: 13, color: "#64748b", fontWeight: 400 }}>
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
                      flexWrap: "wrap",
                    }}
                  >
                    <input
                      placeholder={`Enter ${opt.name} value`}
                      value={v.value}
                      disabled={!canEditContent}
                      onChange={(e) => {
                        const next = structuredClone(options);
                        next[oi].values[vi].value = e.target.value;
                        setOptions(next);
                      }}
                      style={{ ...input, flex: 1, minWidth: 160 }}
                    />
                    {canEditContent && (
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const next = structuredClone(options);
                          next[oi].values[vi].file = e.target.files?.[0] || null;
                          setOptions(next);
                        }}
                      />
                    )}
                    {(v.image?.url || v.file) && (
                      <img
                        src={
                          v.file
                            ? URL.createObjectURL(v.file)
                            : v.image.url
                        }
                        alt=""
                        style={{
                          width: 40,
                          height: 40,
                          objectFit: "cover",
                          borderRadius: 4,
                        }}
                      />
                    )}
                    {canEditContent && opt.values.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = structuredClone(options);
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

                {canEditContent && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = structuredClone(options);
                      next[oi].values.push({
                        value: "",
                        image: null,
                        file: null,
                        sortOrder: next[oi].values.length,
                      });
                      setOptions(next);
                    }}
                    style={btnSecondary}
                  >
                    + Add {opt.name}
                  </button>
                )}
              </div>
            ))
          )}

          <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
            <button
              type="button"
              onClick={() => setStep(1)}
              style={btnSecondary}
              disabled={loading}
            >
              ← Back
            </button>
            {canEditContent && (
              <button
                type="button"
                onClick={handleStep2}
                disabled={loading || options.length === 0}
                style={btnPrimary}
              >
                {loading ? "Saving..." : "Next: Generate Variants →"}
              </button>
            )}
            {!canEditContent && (
              <button type="button" onClick={() => setStep(3)} style={btnPrimary}>
                View Variants →
              </button>
            )}
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div style={card}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <p style={{ margin: 0, fontWeight: 500 }}>
              Set Price & Stock for each combination
            </p>
            {canEditContent && (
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
            )}
          </div>

          {variants.length === 0 ? (
            <p style={{ color: "#64748b" }}>
              No variants yet. Go back to Options and generate them.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={table}>
                <thead>
                  <tr>
                    {canEditContent && (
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
                    )}
                    {options.map((o) => (
                      <th key={String(o.attribute)}>{o.name}</th>
                    ))}
                    <th>SKU</th>
                    <th>Price</th>
                    <th>Compare at</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((v, i) => (
                    <tr
                      key={v.combinationKey || i}
                      style={{
                        background: v.selected ? "#f0fdf4" : "#f8fafc",
                        opacity: v.selected ? 1 : 0.65,
                      }}
                    >
                      {canEditContent && (
                        <td>
                          <input
                            type="checkbox"
                            checked={!!v.selected}
                            onChange={(e) => {
                              const next = [...variants];
                              next[i] = {
                                ...next[i],
                                selected: e.target.checked,
                              };
                              setVariants(next);
                            }}
                          />
                        </td>
                      )}

                      {(v.combination || []).map((c, ci) => (
                        <td key={ci}>{c.value ?? c.slug ?? "—"}</td>
                      ))}

                      <td>
                        <input
                          value={v.sku || ""}
                          disabled={!canEditContent || !v.selected}
                          onChange={(e) => {
                            const next = [...variants];
                            next[i] = { ...next[i], sku: e.target.value };
                            setVariants(next);
                          }}
                          style={{ width: 120 }}
                          placeholder="SKU"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={v.price ?? ""}
                          disabled={!canEditContent || !v.selected}
                          onChange={(e) => {
                            const next = [...variants];
                            next[i] = { ...next[i], price: e.target.value };
                            setVariants(next);
                          }}
                          style={{ width: 90 }}
                          placeholder="0"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={v.compareAtPrice ?? ""}
                          disabled={!canEditContent || !v.selected}
                          onChange={(e) => {
                            const next = [...variants];
                            next[i] = {
                              ...next[i],
                              compareAtPrice: e.target.value,
                            };
                            setVariants(next);
                          }}
                          style={{ width: 90 }}
                          placeholder="—"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={v.stock ?? ""}
                          disabled={!canEditContent || !v.selected}
                          onChange={(e) => {
                            const next = [...variants];
                            next[i] = { ...next[i], stock: e.target.value };
                            setVariants(next);
                          }}
                          style={{ width: 80 }}
                          placeholder="0"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ marginTop: 12, color: "#64748b", fontSize: 14 }}>
            Selected:{" "}
            <strong>{variants.filter((v) => v.selected).length}</strong> /{" "}
            {variants.length} combinations
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 28, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setStep(2)} style={btnSecondary}>
              ← Back
            </button>
            {canEditContent && (
              <>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={loading}
                  style={btnSecondary}
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  style={btnPrimary}
                >
                  {loading ? "Submitting..." : "Submit for Approval"}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => navigate("/seller/products")}
              style={btnSecondary}
            >
              Back to list
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

function normalizeVariantPayload(v) {
  return {
    combination: v.combination,
    combinationKey: v.combinationKey,
    sku: v.sku?.trim?.() || v.sku || "",
    price: Number(v.price) || 0,
    compareAtPrice:
      v.compareAtPrice !== "" && v.compareAtPrice != null
        ? Number(v.compareAtPrice)
        : undefined,
    stock: Number(v.stock) || 0,
    image: v.image || undefined,
    isActive: v.isActive !== false,
  };
}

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