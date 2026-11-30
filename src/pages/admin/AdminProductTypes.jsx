import { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";
import AdminSelect from "../../components/AdminSelect";
import DateRangeFilter from "../../components/DateRangeFilter";
import ProductTypeForm from "./ProductTypeForm";
import "../../styles/adminProductType.css";
const PT_BASE = "/product-type";
const CAT_BASE = "/category";
const ATTR_BASE = "/attribute";

export default function AdminProductTypes() {
  const [productTypes, setProductTypes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [allAttributes, setAllAttributes] = useState([]);

  const [tab, setTab] = useState("active");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingPt, setEditingPt] = useState(null);

  const categoryOptions = [
    { value: "", label: "All Categories" },
    ...categories.map((category) => ({
      value: category._id,
      label: category.name,
    })),
  ];

  const closeForm = useCallback(() => {
    setShowForm(false);
    setEditingPt(null);
  }, []);

  useEffect(() => {
    if (!showForm) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeForm();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showForm, closeForm]);


  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [catRes, attrRes] = await Promise.all([
          api.get(`${CAT_BASE}/getAllCategory`, {
            params: {
              isActive: "true",
              limit: 100,
            },
          }),
          api.get(`${ATTR_BASE}/`, {
            params: {
              isActive: "true",
            },
          }),
        ]);

        setCategories(catRes.data.data || []);
        setAllAttributes(attrRes.data.data || []);
      } catch {
      }
    };

    fetchOptions();
  }, []);

  const fetchProductTypes = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        trash: tab === "trash" ? "true" : "false",
        search,
        sort,
        page,
        limit: 15,
      };

      if (categoryFilter) {
        params.category = categoryFilter;
      }

      if (startDate) {
        params.startDate = startDate;
      }

      if (endDate) {
        params.endDate = endDate;
      }

      const res = await api.get(`${PT_BASE}/`, { params });

      setError("");
      setProductTypes(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load product types"
      );
    } finally {
      setLoading(false);
    }
  }, [tab, search, categoryFilter, sort, startDate, endDate, page]);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (active) fetchProductTypes();
    });

    return () => {
      active = false;
    };
  }, [fetchProductTypes]);

  
  const handleOpenCreate = () => {
    setEditingPt(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  };


  const handleOpenEdit = (pt) => {
    setEditingPt(pt);
    setShowForm(true);
    setError("");
    setSuccess("");
  };


  const handleFormSuccess = (msg) => {
    setShowForm(false);
    setEditingPt(null);
    setSuccess(msg);
    fetchProductTypes();
  };

 
  const handleSoftDelete = async (id) => {
    setError("");
    setSuccess("");

    if (!window.confirm("Move this product type to trash?")) {
      return;
    }

    try {
      const res = await api.delete(
        `${PT_BASE}/delete/${id}`
      );

      setSuccess(res.data.message || "Moved to trash");

      await fetchProductTypes();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to move to trash"
      );
    }
  };


  const handleRestore = async (id) => {
    setError("");
    setSuccess("");

    try {
      const res = await api.patch(
        `${PT_BASE}/restore/${id}`
      );

      setSuccess(
        res.data.message || "Product type restored"
      );

      await fetchProductTypes();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to restore"
      );
    }
  };

  return (
    <div className="pt-manager">

  
      <div className="pt-header">
        <div>
          <h1>Product Type Management</h1>

          <p className="pt-subtitle">
            Map categories to product schemas and variant attributes
          </p>
        </div>

        {!showForm && (
          <button
            onClick={handleOpenCreate}
            className="btn-create"
          >
            + New Product Type
          </button>
        )}
      </div>

   
      {showForm && (
        <div
          className="pt-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="pt-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pt-form-title"
          >
            <ProductTypeForm
              editingPt={editingPt}
              categories={categories}
              allAttributes={allAttributes}
              onSuccess={handleFormSuccess}
              onCancel={closeForm}
            />
          </div>
        </div>
      )}

      
      <div className="pt-toolbar">

        <div className="pt-tabs">
          <button
            className={
              tab === "active"
                ? "tab-btn active"
                : "tab-btn"
            }
            onClick={() => {
              setTab("active");
              setPage(1);
            }}
          >
            Active Types
          </button>

          <button
            className={
              tab === "trash"
                ? "tab-btn active trash"
                : "tab-btn"
            }
            onClick={() => {
              setTab("trash");
              setPage(1);
            }}
          >
            Trash
          </button>
        </div>

        <div className="pt-filters">

          <AdminSelect
            ariaLabel="Filter by category"
            className="pt-select"
            wrapperClassName="pt-category-filter"
            value={categoryFilter}
            options={categoryOptions}
            onChange={(value) => {
              setCategoryFilter(value);
              setPage(1);
            }}
          />

         
          <AdminSelect
            ariaLabel="Sort product types"
            className="pt-select"
            value={sort}
            options={[
              { value: "-createdAt", label: "Newest First" },
              { value: "createdAt", label: "Oldest First" },
              { value: "name", label: "Name (A → Z)" },
              { value: "-name", label: "Name (Z → A)" },
            ]}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
          />

          <DateRangeFilter
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={(value) => {
              setStartDate(value);
              setPage(1);
            }}
            onEndDateChange={(value) => {
              setEndDate(value);
              setPage(1);
            }}
          />

         
          <input
            type="text"
            className="pt-search"
            placeholder="Search product type..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

        </div>
      </div>

     
      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="alert-success">
          {success}
        </div>
      )}

     
      <div className="pt-table-wrap">

        {loading ? (
          <p className="pt-empty">
            Loading product types...
          </p>
        ) : productTypes.length === 0 ? (
          <p className="pt-empty">
            No {tab} product types found.
          </p>
        ) : (

          <table className="pt-table">

            <thead>
              <tr>
                <th>Image</th>
                <th>Name</th>
                <th>Category</th>
                <th>Attributes</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {productTypes.map((pt) => (
                <tr key={pt._id}>

              
                  <td>
                    {pt.image?.url ? (
                      <img
                        src={pt.image.url}
                        alt={pt.name}
                        className="pt-thumb"
                      />
                    ) : (
                      <span className="pt-empty">
                        No image
                      </span>
                    )}
                  </td>

                 
                  <td>
                    <div className="pt-name">
                      {pt.name}
                    </div>

                    <small className="pt-slug">
                      {pt.slug}
                    </small>
                  </td>

                 
                  <td>
                    <span className="cat-pill">
                      {pt.category?.name || "Unassigned"}
                    </span>
                  </td>

                  
                  <td>
                    <div className="attr-pill-list">
                      {(pt.attributes || []).map((a) => (
                        <span
                          key={
                            a.attribute?._id ||
                            a.attribute
                          }
                          className={
                            a.isVariant
                              ? "attr-chip variant"
                              : "attr-chip"
                          }
                        >
                          {a.attribute?.name || "Attr"}

                          {a.isRequired ? "*" : ""}

                          {a.isVariant
                            ? " (Variant)"
                            : ""}
                        </span>
                      ))}
                    </div>
                  </td>

                 
                  <td>
                    <small className="pt-date-text">
                      {pt.createdAt
                        ? new Date(
                            pt.createdAt
                          ).toLocaleDateString()
                        : "—"}
                    </small>
                  </td>

                 
                  <td className="pt-actions">
                    {tab === "active" ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenEdit(pt)
                          }
                          className="btn-edit"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleSoftDelete(pt._id)
                          }
                          className="btn-delete"
                        >
                          Move to Trash
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          handleRestore(pt._id)
                        }
                        className="btn-restore"
                      >
                        Restore
                      </button>
                    )}
                  </td>

                </tr>
              ))}
            </tbody>

          </table>
        )}

      </div>

    
      {totalPages > 1 && (
        <div className="admin-list-pagination pt-pagination">
          <div>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              ‹ Prev
            </button>
            <span>{page}/{totalPages}</span>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next ›
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
