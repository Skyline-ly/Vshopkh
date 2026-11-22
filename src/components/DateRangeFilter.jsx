import "./dateRangeFilter.css";

export default function DateRangeFilter({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}) {
  return (
    <div className="admin-date-range">
      <label className="admin-date-range__field">
        <span>From</span>
        <input
          type="date"
          value={startDate}
          max={endDate || undefined}
          onChange={(event) => onStartDateChange(event.target.value)}
        />
      </label>

      <label className="admin-date-range__field">
        <span>To</span>
        <input
          type="date"
          value={endDate}
          min={startDate || undefined}
          onChange={(event) => onEndDateChange(event.target.value)}
        />
      </label>

      {(startDate || endDate) && (
        <button
          type="button"
          className="admin-date-range__clear"
          onClick={() => {
            onStartDateChange("");
            onEndDateChange("");
          }}
        >
          Clear dates
        </button>
      )}
    </div>
  );
}
