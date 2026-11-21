import { Link } from "react-router-dom";
import "../../styles/auth.css";

export default function CustomerOrders() {
  return (
    <div className="auth-container">
      <section className="auth-card">
        <h2>My orders</h2>
        <p className="auth-subtitle">
          Order history is not connected yet. Once orders are available, they
          will appear here.
        </p>
        <Link to="/shop">Continue shopping</Link>
      </section>
    </div>
  );
}