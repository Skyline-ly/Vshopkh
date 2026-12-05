
import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";
import LoadingSpinner from "../../components/LoadingSpinner";
import {
  getProduct,
  updateProduct,
  updateVariations,
  generateVariants,
  saveVariants,
  submitProduct,
} from "../../api/product";


export default function ProductWizard() {
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const step = Math.min(3, Math.max(0, Number(sp.get("step") || 0)));
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [optionGroups, setOptionGroups] = useState([]);
  const [variantRows, setVariantRows] = useState([]);
  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["seller-product", id],
    queryFn: () => getProduct(id),
    enabled: Boolean(id),
  });

  const product = data?.data;

  const isLive =
    product && ["approved", "published"].includes(product.status);

  const pendingRevision =
    isLive && product?.pendingRevision?.status === "pending"
      ? product.pendingRevision
      : null;

  const ptId = product?.productType?._id || product?.productType;

  const { data: ptData } = useQuery({
    queryKey: ["product-type", ptId],
    enabled: Boolean(ptId),
    queryFn: () =>
      api.get(`/product-type/${ptId}`).then((r) => r.data),
  });

  
  useEffect(() => {
    if (!product) return;

    const source = pendingRevision || product;

    setName(source.name || product.name || "");
    setDescription(
      source.description ?? product.description ?? ""
    );

    const existingVariants =
      source.variants?.length
        ? source.variants
        : product.variants || [];

    setVariantRows(
      existingVariants.map((v) => ({
        combination: v.combination || [],
        combinationKey: v.combinationKey || "",
        price: v.price ?? 0,
        stock: v.stock ?? 0,
        sku: v.sku || "",
        image: v.image || undefined,
        isActive: v.isActive !== false,
      }))
    );
  }, [product, pendingRevision]);


  useEffect(() => {
    if (!ptData?.data || !product) return;

    const variantAttrs = (
      ptData.data.attributes || []
    ).filter((a) => a.isVariant);

    const savedOptions =
      pendingRevision?.options?.length
        ? pendingRevision.options
        : product.options || [];

    setOptionGroups(
      variantAttrs.map((a) => {
        const attrId = a.attribute?._id || a.attribute;

        const existing = savedOptions.find(
          (o) =>
            String(o.attribute?._id || o.attribute) ===
            String(attrId)
        );

        return {
          attribute: attrId,
          label: a.attribute?.name || "Option",
          values: existing?.values?.length
            ? existing.values.map((v) => ({
                value: v.value || "",
                image: v.image || null,
                file: null,
              }))
            : [{ value: "", image: null, file: null }],
        };
      })
    );
  }, [ptData, product, pendingRevision]);

  const clearMessages = () => {
    setMsg("");
    setErrMsg("");
  };

  const onError = (err) => {
    setMsg("");
    setErrMsg(
      err.response?.data?.message ||
        err.message ||
        "Something went wrong"
    );
  };

  const goToStep = (nextStep) => {
    setSp({ step: String(nextStep) });
    clearMessages();
  };


  const saveBasics = useMutation({
    mutationFn: () => updateProduct(id, { name, description }),

    onSuccess: (res) => {
      setErrMsg("");
      setMsg(res.message || "Product details saved");

      qc.invalidateQueries({
        queryKey: ["seller-product", id],
      });

      goToStep(1);
    },

    onError,
  });


  const loadGenerated = async () => {
    clearMessages();

    try {
      const res = await generateVariants(id);
      const generated = res.data || [];

      setVariantRows((previous) =>
        generated.map((row) => {
          const match = previous.find(
            (p) =>
              p.combinationKey === row.combinationKey
          );

          return match
            ? {
                ...row,
                price: match.price ?? 0,
                stock: match.stock ?? 0,
                sku: match.sku || "",
                image: match.image || undefined,
                isActive: match.isActive !== false,
              }
            : {
                ...row,
                price: 0,
                stock: 0,
                sku: "",
                image: undefined,
                isActive: true,
              };
        })
      );
    } catch (err) {
      onError(err);
    }
  };

 
  const saveOptions = useMutation({
    mutationFn: async () => {
      const fd = new FormData();

      const cleaned = optionGroups
        .map((group) => ({
          attribute: group.attribute,
          values: group.values
            .filter((v) => v.value.trim())
            .map((v, index) => {
              if (v.file) {
                fd.append(
                  `image_${group.attribute}_${index}`,
                  v.file
                );
              }

              return {
                value: v.value.trim(),
                image: v.image,
              };
            }),
        }))
        .filter((group) => group.values.length > 0);

      fd.append("options", JSON.stringify(cleaned));

      return updateVariations(id, fd);
    },

    onSuccess: async (res) => {
      setErrMsg("");
      setMsg(res.message || "Variations saved");

      await qc.invalidateQueries({
        queryKey: ["seller-product", id],
      });

      await loadGenerated();

      goToStep(2);
    },

    onError,
  });


  const saveVars = useMutation({
    mutationFn: () => saveVariants(id, variantRows),

    onSuccess: (res) => {
      setErrMsg("");
      setMsg(res.message || "Variants saved");

      qc.invalidateQueries({
        queryKey: ["seller-product", id],
      });

      goToStep(3);
    },

    onError,
  });


  const doSubmit = useMutation({
    mutationFn: () => submitProduct(id),

    onSuccess: (res) => {
      setErrMsg("");
      setMsg(res.message || "Product submitted");

      qc.invalidateQueries({
        queryKey: ["seller-product", id],
      });
    },

    onError,
  });

  const updateOptionValue = (
    groupIndex,
    valueIndex,
    changes
  ) => {
    setOptionGroups((previous) =>
      previous.map((group, gi) =>
        gi === groupIndex
          ? {
              ...group,
              values: group.values.map((value, vi) =>
                vi === valueIndex
                  ? { ...value, ...changes }
                  : value
              ),
            }
          : group
      )
    );
  };

  const updateVariant = (index, field, value) => {
    setVariantRows((previous) =>
      previous.map((row, i) =>
        i === index
          ? { ...row, [field]: value }
          : row
      )
    );
  };

  if (isLoading) {
    return (
      <div className="prod-page">
        <LoadingSpinner label="Loading product" />
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="prod-page">
        <p className="msg-danger">Unable to load product.</p>
        <Link className="btn" to="/seller/products">
          Back to products
        </Link>
      </div>
    );
  }

  const isBusy =
    saveBasics.isPending ||
    saveOptions.isPending ||
    saveVars.isPending ||
    doSubmit.isPending;

  return (
    <div className="prod-page" style={{ maxWidth: 880 }}>
      <div className="prod-header">
        <h1>{product.name}</h1>

        <Link className="btn" to="/seller/products">
          ← Back to products
        </Link>
      </div>

      {isLive && (
        <p
          className="prod-card"
          style={{
            borderColor: "#f59e0b",
            marginBottom: 12,
          }}
        >
          This product is <b>live</b>. Content, option, and
          variant changes are saved as a <b>pending revision</b>.
          Customers continue seeing the current live version
          until an admin approves the revision. Stock and price
          can be updated immediately through your separate
          stock and price feature.
        </p>
      )}

      {pendingRevision && (
        <p className="prod-card">
          <b>Pending revision:</b> Your changes are waiting
          for admin review.
        </p>
      )}

      {product.pendingRevision?.status === "rejected" && (
        <p className="msg-danger">
          Your previous revision was rejected:{" "}
          {product.pendingRevision.rejectionReason ||
            "No reason provided"}
        </p>
      )}

      {product.status === "rejected" && (
        <p className="msg-danger">
          Product rejected:{" "}
          {product.rejectionReason || "No reason provided"}
        </p>
      )}

      {errMsg && <p className="msg-danger">{errMsg}</p>}
      {msg && <p className="msg-ok">{msg}</p>}

      <div className="prod-tabs">
        {["Basics", "Variations", "Variants", "Review"].map(
          (label, index) => (
            <button
              key={label}
              type="button"
              className={`btn ${
                index === step ? "btn-active" : ""
              }`}
              onClick={() => goToStep(index)}
            >
              {label}
            </button>
          )
        )}
      </div>

     
      {step === 0 && (
        <div className="prod-card prod-form">
          <label>Name</label>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Product name"
          />

          <label>Description</label>

          <textarea
            rows={4}
            value={description}
            onChange={(e) =>
              setDescription(e.target.value)
            }
            placeholder="Describe your product"
          />

          <button
            type="button"
            className="btn btn-primary"
            disabled={saveBasics.isPending || !name.trim()}
            onClick={() => saveBasics.mutate()}
          >
            {saveBasics.isPending
              ? "Saving..."
              : "Save & continue"}
          </button>
        </div>
      )}

  
      {step === 1 && (
        <div className="prod-card">
          {optionGroups.length === 0 ? (
            <p className="prod-meta">
              No variant attributes are configured for this
              product type. Configure variant attributes in
              your product type first.
            </p>
          ) : (
            optionGroups.map((group, groupIndex) => (
              <div
                key={group.attribute}
                className="opt-box"
              >
                <div
                  className="prod-header"
                  style={{ marginBottom: 8 }}
                >
                  <strong>{group.label}</strong>

                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      setOptionGroups((previous) =>
                        previous.map((g, i) =>
                          i === groupIndex
                            ? {
                                ...g,
                                values: [
                                  ...g.values,
                                  {
                                    value: "",
                                    image: null,
                                    file: null,
                                  },
                                ],
                              }
                            : g
                        )
                      )
                    }
                  >
                    + Add {group.label}
                  </button>
                </div>

                {group.values.map((value, valueIndex) => (
                  <div
                    key={valueIndex}
                    className="opt-val-row"
                  >
                    <input
                      placeholder={`e.g. ${group.label} value`}
                      value={value.value}
                      onChange={(e) =>
                        updateOptionValue(
                          groupIndex,
                          valueIndex,
                          { value: e.target.value }
                        )
                      }
                    />

                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file =
                          e.target.files?.[0] || null;

                        updateOptionValue(
                          groupIndex,
                          valueIndex,
                          { file }
                        );
                      }}
                    />

                    {value.image?.url && !value.file && (
                      <img
                        src={value.image.url}
                        alt={value.value}
                        style={{
                          width: 48,
                          height: 48,
                          objectFit: "cover",
                        }}
                      />
                    )}

                    {value.file && (
                      <span className="prod-meta">
                        {value.file.name}
                      </span>
                    )}

                    {group.values.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() =>
                          setOptionGroups((previous) =>
                            previous.map((g, i) =>
                              i === groupIndex
                                ? {
                                    ...g,
                                    values: g.values.filter(
                                      (_, vi) =>
                                        vi !== valueIndex
                                    ),
                                  }
                                : g
                            )
                          )
                        }
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ))
          )}

          <button
            type="button"
            className="btn btn-primary"
            disabled={
              saveOptions.isPending ||
              optionGroups.length === 0
            }
            onClick={() => saveOptions.mutate()}
          >
            {saveOptions.isPending
              ? "Saving..."
              : "Save variations"}
          </button>
        </div>
      )}

   
            {step === 2 && (
        <div className="prod-card">
          <div className="prod-header">
            <h3 style={{ margin: 0 }}>Generated variants</h3>

            <button
              type="button"
              className="btn"
              onClick={loadGenerated}
            >
              Generate combinations
            </button>
          </div>

          {variantRows.length === 0 ? (
            <p className="prod-meta">
              No variants generated yet. Save your variations
              first, then generate combinations.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 52, textAlign: "center" }}>
                      Sell
                    </th>
                    <th>Combination</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>SKU</th>
                  </tr>
                </thead>

                <tbody>
                  {variantRows.map((row, index) => {
                    const isSellable = row.isActive !== false;
                    const readableLabel = (
                      row.combination || []
                    )
                      .map((item) => item.value)
                      .join(" / ");

                    return (
                      <tr
                        key={row.combinationKey || index}
                        style={{ opacity: isSellable ? 1 : 0.45 }}
                      >
                        <td style={{ textAlign: "center" }}>
                          <input
                            type="checkbox"
                            checked={isSellable}
                            title="Check to sell this combination"
                            onChange={(e) =>
                              updateVariant(
                                index,
                                "isActive",
                                e.target.checked
                              )
                            }
                          />
                        </td>

                        <td>{readableLabel}</td>

                        <td>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            disabled={!isSellable}
                            value={isSellable ? row.price : 0}
                            onChange={(e) =>
                              updateVariant(
                                index,
                                "price",
                                e.target.value
                              )
                            }
                          />
                        </td>

                        <td>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            disabled={!isSellable}
                            value={isSellable ? row.stock : 0}
                            onChange={(e) =>
                              updateVariant(
                                index,
                                "stock",
                                e.target.value
                              )
                            }
                          />
                        </td>

                        <td>
                          <input
                            type="text"
                            disabled={!isSellable}
                            value={isSellable ? row.sku : ""}
                            onChange={(e) =>
                              updateVariant(
                                index,
                                "sku",
                                e.target.value
                              )
                            }
                            placeholder="SKU"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary"
            style={{
              width: "100%",
              marginTop: 16,
            }}
            disabled={
              saveVars.isPending ||
              variantRows.length === 0 ||
              !variantRows.some((r) => r.isActive !== false)
            }
            onClick={() => saveVars.mutate()}
          >
            {saveVars.isPending
              ? "Saving..."
              : "Save variants"}
          </button>
        </div>
      )}


   
      {step === 3 && (
        <div className="prod-card">
          <h3>Review product</h3>

          <p>
            <b>Name:</b> {name}
          </p>

          <p>
            <b>Description:</b>{" "}
            {description || "No description"}
          </p>

          <p>
            <b>Product status:</b> {product.status}
          </p>

          <p>
            <b>Variation groups:</b> {optionGroups.length}
          </p>

          <p>
            <b>Variants:</b> {variantRows.length}
          </p>

          {isLive ? (
            <p>
              Your changes are submitted as a pending revision.
              The current live product remains visible to
              customers until admin approval.
            </p>
          ) : (
            <>
              <p>
                Review your product details and variants before
                submitting it for admin approval.
              </p>

              <button
                type="button"
                className="btn btn-primary"
                disabled={
                  doSubmit.isPending ||
                  product.status === "pending"
                }
                onClick={() => doSubmit.mutate()}
              >
                {doSubmit.isPending
                  ? "Submitting..."
                  : product.status === "pending"
                    ? "Waiting for approval"
                    : "Submit for approval"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
