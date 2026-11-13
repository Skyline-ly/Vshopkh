
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAllUsers } from "../../api/apiendpoint";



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
        setError(
          err.response?.data?.message || "Failed to load users."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [page, role, sellerStatus]);

  return (
    <div style={{ padding: "25px" }}>
      <h2>Manage Users</h2>

      <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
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

      {error && <p style={{ color: "red" }}>{error}</p>}

      {loading ? (
        <p>Loading users...</p>
      ) : (
        <>
          <p>Total users: {pagination.total}</p>

          <table style={tableStyle}>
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
                  <td>{user.username}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{user.sellerStatus || "Not applied"}</td>
                  <td>
                    {user.sellerApplications?.[0]?._id ? (
                      <Link to={`/admin/applications/${user.sellerApplications[0]._id}`}>
                        View Application
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ marginTop: "20px" }}>
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>

            <span style={{ margin: "0 15px" }}>
              Page {page} of {pagination.pages}
            </span>

            <button
              disabled={page >= pagination.pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse",
  textAlign: "left",
};

export default ManageUsers;
