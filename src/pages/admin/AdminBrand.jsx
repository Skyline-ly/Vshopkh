import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AdminSelect from "../../components/AdminSelect";
import api from "../../api/axios";
import LoadingSpinner from "../../components/LoadingSpinner";
const PAGE_SIZE = 20;
export default function AdminBrands() {
  const qc = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [productType, setProductType] = useState("");
  const [specInput, setSpecInput] = useState("");
  const [specFields, setSpecFields] = useState([]);
  const [errMsg, setErrMsg] = useState("");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [productTypeFilter, setProductTypeFilter] = useState("");
  const [showTrash, setShowTrash] = useState(false);
  const [actionError, setActionError] = useState("");
  const { data: brandsRes, isLoading } = useQuery({
    queryKey: ["admin-brands", showTrash],
    queryFn: () =>
      api.get("/brand", { params: { showTrash } }).then((r) => r.data),
  });
  const { data: typesRes } = useQuery({
    queryKey: ["public-product-types"],
    queryFn: () => api.get("/product-type/public").then((r) => r.data),
  });

  const resetForm = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setName("");
    setProductType("");
    setSpecInput("");
    setSpecFields([]);
    setErrMsg("");
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };


  const saveMut = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        productType: productType || null,
        specFields,
      };

      return editingId
        ? api.put(`/brand/${editingId}`, payload).then((r) => r.data)
        : api.post("/brand", payload).then((r) => r.data);
    },

    onSuccess: () => {
      resetForm();
      setPage(1);
      qc.invalidateQueries({ queryKey: ["admin-brands"] });
    },

    onError: (e) => {
      setErrMsg(
        e.response?.data?.message || "Failed to save brand"
      );
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id) =>
      api.delete(`/brand/${id}`).then((r) => r.data),

    onSuccess: (_, id) => {
      if (editingId === id) {
        resetForm();
      }

      qc.invalidateQueries({ queryKey: ["admin-brands"] });
    },
    onError: (e) => {
      setActionError(e.response?.data?.message || "Failed to move brand to trash");
    },
  });

  const restoreMut = useMutation({
    mutationFn: (id) =>
      api.patch(`/brand/restore/${id}`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-brands"] });
    },
    onError: (e) => {
      setActionError(e.response?.data?.message || "Failed to restore brand");
    },
  });

  const startEdit = (brand) => {
    setErrMsg("");
    setEditingId(brand._id);
    setName(brand.name || "");
    setProductType(
      brand.productType?._id || brand.productType || ""
    );
    setSpecFields(brand.specFields || []);
    setIsModalOpen(true);
  };

  const addSpecField = () => {
    const trimmed = specInput.trim();

    if (!trimmed) return;

    const alreadyExists = specFields.some(
      (field) => field.toLowerCase() === trimmed.toLowerCase()
    );

    if (alreadyExists) return;

    setSpecFields((prev) => [...prev, trimmed]);
    setSpecInput("");
  };

  const removeSpecField = (index) => {
    setSpecFields((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  const productTypes = typesRes?.data || [];
  const allBrands = brandsRes?.data || [];
  const normalizedSearch = search.trim().toLowerCase();
  const brands = allBrands.filter((brand) => {
    const matchesSearch =
      !normalizedSearch ||
      brand.name?.toLowerCase().includes(normalizedSearch) ||
      brand.specFields?.some((field) =>
        field.toLowerCase().includes(normalizedSearch)
      );

    const brandProductType =
      brand.productType?._id || brand.productType || "";
    const matchesProductType =
      !productTypeFilter ||
      (productTypeFilter === "all"
        ? !brandProductType
        : brandProductType === productTypeFilter);

    return matchesSearch && matchesProductType;
  });

  const pageCount = Math.max(
    1,
    Math.ceil(brands.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, pageCount);

  const visibleBrands = brands.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const pageNumbers = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) =>
      Math.max(1, Math.min(currentPage - 2, pageCount - 4)) + index
  );

  return (
    <div className="admin-brands-page">
      <div className="admin-brands-header">
        <div>
          <h1>Brands &amp; Specification Templates</h1>
          <p className="admin-brands-subtitle">
            Step 1: Create Category &amp; Product Type first. Step 2:
            Create Brands and define the specification fields sellers
            fill out when choosing that brand.
          </p>
        </div>
      </div>

      <div className="admin-brands-toolbar">
        <AdminSelect
          className="admin-brand-filter"
          value={productTypeFilter}
          onChange={(value) => {
            setProductTypeFilter(value);
            setPage(1);
          }}
          ariaLabel="Filter by product type"
          options={[
            { value: "", label: "All Product Types" },
            { value: "all", label: "No Product Type" },
            ...productTypes.map((pt) => ({
              value: pt._id,
              label: pt.name,
            })),
          ]}
        />
        <div className="admin-brand-toolbar-actions">
          <button
            type="button"
            className="admin-brand-secondary-button"
            onClick={() => {
              setShowTrash((value) => !value);
              setActionError("");
              setPage(1);
            }}
          >
            {showTrash ? "← Active Brands" : "Trash"}
          </button>
          {!showTrash && (
            <button
              type="button"
              className="admin-brand-primary-button"
              onClick={openCreateModal}
            >
              + New Brand
            </button>
          )}
        </div>
        <input
          type="search"
          className="admin-brand-search"
          placeholder="Search brand or specification..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {actionError && (
        <div className="admin-brand-error" role="alert">
          {actionError}
        </div>
      )}

      {isModalOpen && (
        <div className="modal-backdrop">
          <div
            className="modal-card admin-brand-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-brand-modal-title"
          >
            <div className="admin-brand-modal-header">
              <h2 id="admin-brand-modal-title">
                {editingId ? "Edit Brand" : "Create Brand"}
              </h2>
              <button
                type="button"
                className="admin-brand-modal-close"
                onClick={resetForm}
                disabled={saveMut.isPending}
                aria-label="Close brand form"
              >
                ×
              </button>
            </div>

            {errMsg && (
              <div className="admin-brand-error">{errMsg}</div>
            )}

            <form
              className="admin-brand-form"
              onSubmit={(e) => {
                e.preventDefault();
                setErrMsg("");
                saveMut.mutate();
              }}
            >
              <div className="admin-brand-form-fields">
                <label className="admin-brand-field">
                  <span>Brand Name *</span>
                  <input
                    className="admin-brand-control"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Apple or Samsung"
                    required
                  />
                </label>

                <label className="admin-brand-field">
                  <span>Product Type (Optional)</span>
                  <AdminSelect
                    className="admin-brand-control"
                    value={productType}
                    onChange={setProductType}
                    ariaLabel="Product type"
                    fullWidth
                    options={[
                      { value: "", label: "All Product Types" },
                      ...productTypes.map((pt) => ({
                        value: pt._id,
                        label: pt.name,
                      })),
                    ]}
                  />
                </label>
              </div>

              <label className="admin-brand-spec-label">
                Specification Fields for Sellers
              </label>
              <div className="admin-brand-spec-entry">
                <input
                  className="admin-brand-control"
                  value={specInput}
                  onChange={(e) => setSpecInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSpecField();
                    }
                  }}
                  placeholder="e.g., Refresh Rate, Battery, Chipset..."
                />
                <button
                  type="button"
                  onClick={addSpecField}
                  className="admin-brand-secondary-button"
                >
                  + Add Field
                </button>
              </div>

              <div className="admin-brand-spec-fields">
                {specFields.map((field, idx) => (
                  <span
                    key={`${field}-${idx}`}
                    className="admin-brand-spec-chip"
                  >
                    {field}
                    <button
                      type="button"
                      className="admin-brand-remove-field"
                      onClick={() => removeSpecField(idx)}
                      aria-label={`Remove ${field}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
                {specFields.length === 0 && (
                  <p className="admin-brand-empty-spec">
                    No specification fields added yet.
                  </p>
                )}
              </div>

              <div className="admin-brand-form-actions">
                <button
                  type="button"
                  onClick={resetForm}
                  className="admin-brand-secondary-button"
                  disabled={saveMut.isPending}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMut.isPending}
                  className="admin-brand-primary-button"
                >
                  {saveMut.isPending
                    ? "Saving..."
                    : editingId
                    ? "Update Brand"
                    : "Create Brand"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isLoading ? (
        <LoadingSpinner label="Loading brands" />
      ) : (
        <div className="aa-table-wrap seller-approvals-table-wrap admin-brands-list">
          <table className="aa-table seller-approvals-table admin-brands-table">
            <thead>
              <tr>
                <th>Brand</th>
                <th>Product Type</th>
                <th>Specification Fields</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {visibleBrands.map((b) => (
                <tr key={b._id}>
                  <td className="admin-brand-name">
                    {b.name}
                  </td>

                  <td>
                    {b.productType?.name ||
                      "All Product Types"}
                  </td>

                  <td className="admin-brand-spec-summary">
                    {b.specFields?.join(", ") || "None"}
                  </td>

                  <td>
                    <div className="admin-brand-row-actions">
                      {showTrash ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActionError("");
                            restoreMut.mutate(b._id);
                          }}
                          disabled={restoreMut.isPending}
                          className="admin-brand-edit-button"
                        >
                          Restore
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(b)}
                            className="admin-brand-edit-button"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Move brand "${b.name}" to trash?`
                                )
                              ) {
                                setActionError("");
                                deleteMut.mutate(b._id);
                              }
                            }}
                            disabled={deleteMut.isPending}
                            className="admin-brand-delete-button"
                          >
                            Move to Trash
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {brands.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="admin-brand-empty"
                  >
                    {showTrash
                      ? "No brands in trash."
                      : allBrands.length === 0
                      ? "No brands have been added yet."
                      : "No brands match your search or filter."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && brands.length > 0 && (
        <div className="admin-list-pagination">
          <div>
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage <= 1}
              onClick={() =>
                setPage(currentPage - 1)
              }
            >
              ‹
            </button>
            {pageNumbers.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                aria-label={`Page ${pageNumber}`}
                aria-current={pageNumber === currentPage ? "page" : undefined}
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage >= pageCount}
              onClick={() =>
                setPage(currentPage + 1)
              }
            >
              ›
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
