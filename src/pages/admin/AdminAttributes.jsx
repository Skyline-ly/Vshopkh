import { useEffect, useState } from "react";
import api from "../../api/axios";
import DateRangeFilter from "../../components/DateRangeFilter";
import "../../styles/adminAttributes.css";

const BASE_PATH = "/attribute"; 
const INPUT_TYPES = ["select", "text", "color", "number"];

export default function AdminAttributes() {
  const [attributes, setAttributes] = useState([]);
  const [tab, setTab] = useState("active"); 
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAttr, setEditingAttr] = useState(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [inputType, setInputType] = useState("select");
  const [submitting, setSubmitting] = useState(false);

  const fetchAttributes = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        isActive: tab === "active" ? "true" : "false",
        search,
      };
      if (typeFilter) params.inputType = typeFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get(`${BASE_PATH}/`, { params });
      setAttributes(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load attributes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttributes();
  }, [tab, search, typeFilter, startDate, endDate]);

  const handleTabChange = (newTab) => {
    setTab(newTab);
    setError("");
    setSuccess("");
  };

  const openCreateModal = () => {
    setEditingAttr(null);
    setName("");
    setCode("");
    setInputType("select");
    setError("");
    setIsModalOpen(true);
  };

  const openEditModal = (attr) => {
    setEditingAttr(attr);
    setName(attr.name);
    setCode(attr.code);
    setInputType(attr.inputType);
    setError("");
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      return setError("Attribute name is required");
    }

    const payload = {
      name: name.trim(),
      inputType,
    };
    if (code.trim()) {
      payload.code = code.trim();
    }

    setSubmitting(true);
    try {
      if (editingAttr) {
        await api.put(`${BASE_PATH}/update/${editingAttr._id}`, payload);
        setSuccess("Attribute updated successfully");
      } else {
        await api.post(`${BASE_PATH}/create`, payload);
        setSuccess("Attribute created successfully");
      }
      setIsModalOpen(false);
      fetchAttributes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save attribute");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSoftDelete = async (id) => {
    setError("");
    setSuccess("");
    if (!window.confirm("Move this attribute to trash?")) return;

    try {
      const res = await api.delete(`${BASE_PATH}/delete/${id}`);
      setSuccess(res.data.message || "Attribute moved to trash");
      fetchAttributes();
    } catch (err) {
  
      setError(err.response?.data?.message || "Failed to move attribute to trash");
    }
  };

  const handleRestore = async (id) => {
    setError("");
    setSuccess("");
    try {
      const res = await api.patch(`${BASE_PATH}/restore/${id}`);
      setSuccess(res.data.message || "Attribute restored");
      fetchAttributes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to restore attribute");
    }
  };

  return (
    <div className="attr-manager">
      <div className="attr-header">
        <div>
          <h1>Attribute Management</h1>
          <p className="attr-subtitle">
            Define product options like Size, Color, Material, or Storage
          </p>
        </div>

        <button onClick={openCreateModal} className="btn-create">
          + New Attribute
        </button>
      </div>

    
      <div className="attr-toolbar">
        <div className="attr-tabs">
          <button
            className={tab === "active" ? "tab-btn active" : "tab-btn"}
            onClick={() => handleTabChange("active")}
          >
            Active Attributes
          </button>
          <button
            className={tab === "trash" ? "tab-btn active trash" : "tab-btn"}
            onClick={() => handleTabChange("trash")}
          >
            Trash
          </button>
        </div>

        <div className="attr-filters">
          <select
            className="attr-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All Input Types</option>
            {INPUT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.toUpperCase()}
              </option>
            ))}
          </select>

          <input
            type="text"
            className="attr-search"
            placeholder="Search name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <DateRangeFilter
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          />
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      {/* Table */}
      <div className="attr-table-wrap">
        {loading ? (
          <p className="attr-empty">Loading attributes...</p>
        ) : attributes.length === 0 ? (
          <p className="attr-empty">No {tab} attributes found.</p>
        ) : (
          <table className="attr-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Code (Slug)</th>
                <th>Input Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {attributes.map((attr) => (
                <tr key={attr._id}>
                  <td className="attr-name">{attr.name}</td>
                  <td>
                    <code className="attr-code">{attr.code}</code>
                  </td>
                  <td>
                    <span className={`type-badge type-${attr.inputType}`}>
                      {attr.inputType}
                    </span>
                  </td>
                  <td>
                    <span className={attr.isActive ? "badge-active" : "badge-trash"}>
                      {attr.isActive ? "Active" : "In Trash"}
                    </span>
                  </td>
                  <td className="attr-actions">
                    {tab === "active" ? (
                      <>
                        <button
                          onClick={() => openEditModal(attr)}
                          className="btn-edit"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleSoftDelete(attr._id)}
                          className="btn-trash"
                        >
                          Move to Trash
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => handleRestore(attr._id)}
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

     
      {isModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2>{editingAttr ? "Edit Attribute" : "Create Attribute"}</h2>

            <form onSubmit={handleSave}>
              <div className="modal-group">
                <label>Attribute Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Screen Size"
                  required
                />
              </div>

              <div className="modal-group">
                <label>Code (Optional — auto-generated from name if blank)</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g., screen-size"
                />
              </div>

              <div className="modal-group">
                <label>Input Type</label>
                <select
                  value={inputType}
                  onChange={(e) => setInputType(e.target.value)}
                >
                  {INPUT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-cancel"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-save"
                  disabled={submitting}
                >
                  {submitting ? "Saving..." : "Save Attribute"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}