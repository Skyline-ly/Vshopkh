import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAllUsers } from "../../api/apiendpoint";
import "./ManageUsers.css";

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [role, setRole] = useState("");
  const [sellerStatus, setSellerStatus] = useState("");

  const [pagination, setPagination] = useState({
    total: 0,
    pages: 1,
  });

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError("");

        const params = { page, limit: 10 };
        if (role) params.role = role;
        if (sellerStatus) params.sellerStatus = sellerStatus;

        const res = await getAllUsers(params);

        setUsers(res.data.data.users);
        setPagination({
          total: res.data.data.total,
          pages: res.data.data.pages || 1,
        });
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load users.");
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [page, role, sellerStatus]);

  return (
    <div className="users-page">
      <div className="users-header">
        <div>
          <h1>Manage Users</h1>
          <p>View and manage all users & seller applications</p>
        </div>
      </div>

      {/* Filters */}
      <div className="users-toolbar">
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Roles</option>
          <option value="customer">Customer</option>
          <option value="seller">Seller</option>
          <option value="admin">Admin</option>
        </select>

        <select
          value={sellerStatus}
          onChange={(e) => {
            setSellerStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Seller Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <p className="loading-text">Loading users...</p>
      ) : (
        <>
          <div className="total-info">
            Total users: <strong>{pagination.total}</strong>
          </div>

          <div className="table-wrapper">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Seller Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user._id}>
                    <td className="username">{user.username}</td>
                    <td>{user.email}</td>
                    <td>
                      <span className={`role-badge role-${user.role}`}>
                        {user.role}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`status-badge status-${
                          user.sellerStatus || "none"
                        }`}
                      >
                        {user.sellerStatus || "Not applied"}
                      </span>
                    </td>
                    <td>
                      {user.sellerApplications?.[0]?._id ? (
                        <Link
                          to={`/admin/applications/${user.sellerApplications[0]._id}`}
                          className="view-link"
                        >
                          View Application
                        </Link>
                      ) : (
                        <span className="no-action">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pagination">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="page-btn"
            >
              Previous
            </button>

            <span className="page-info">
              Page {page} of {pagination.pages}
            </span>

            <button
              disabled={page >= pagination.pages}
              onClick={() => setPage((p) => p + 1)}
              className="page-btn"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ManageUsers;