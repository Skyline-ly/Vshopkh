import { LoaderCircle } from "lucide-react";
import "../styles/loadingSpinner.css";

export default function LoadingSpinner({ compact = false, label = "Loading" }) {
  return (
    <div
      className={`page-loading-spinner${compact ? " page-loading-spinner--compact" : ""}`}
      role="status"
      aria-label={label}
    >
      <LoaderCircle
        className="page-loading-spinner__icon"
        aria-hidden="true"
      />
    </div>
  );
}
