
import { useState } from "react";
import {
  ClipboardList,
  CalendarDays,
  ChevronDown,
  RotateCcw,
  Info,
  X,
} from "lucide-react";

const ACTIONS = [
  "User Created",
  "User Updated",
  "User Deleted",
  "Company Approved",
  "Company Reopened",
  "Evaluation Unlocked",
  "Certificate Revoked",
  "Settings Updated",
];

const ENTITIES = [
  "User",
  "Student",
  "Company",
  "Application",
  "OJT",
  "Evaluation",
  "Certificate",
  "News",
  "Settings",
];

export default function AuditLog() {
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const resetFilters = () => {
    setAction("");
    setEntity("");
    setStartDate("");
    setEndDate("");
    setDatePickerOpen(false);
  };

  const getDateLabel = () => {
    if (startDate && endDate) {
      return `${startDate} – ${endDate}`;
    }

    if (startDate) return `From ${startDate}`;
    if (endDate) return `Until ${endDate}`;

    return "Select date range...";
  };

  return (
    <div className="audit-page">

      {/* PAGE HEADER */}
      <div className="audit-page-header">
        <div>
          <h2>Audit Log</h2>
          <p>Review read-only system activity and changes.</p>
        </div>
      </div>

      {/* FILTER PANEL */}
      <section className="audit-filter-panel">

        <div className="audit-filter-field">
          <label htmlFor="audit-action">Action</label>

          <select
            id="audit-action"
            value={action}
            onChange={(e) => setAction(e.target.value)}
          >
            <option value="">All Actions</option>

            {ACTIONS.map((item) => (
              <option value={item} key={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="audit-filter-field">
          <label htmlFor="audit-entity">Entity</label>

          <select
            id="audit-entity"
            value={entity}
            onChange={(e) => setEntity(e.target.value)}
          >
            <option value="">All Entities</option>

            {ENTITIES.map((item) => (
              <option value={item} key={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* DATE RANGE */}
        <div className="audit-filter-field audit-date-field">
          <label>Date Range</label>

          <div className="audit-date-wrapper">

            <button
              type="button"
              className="audit-date-trigger"
              onClick={() => setDatePickerOpen((old) => !old)}
              aria-expanded={datePickerOpen}
            >
              <CalendarDays size={19} />

              <span>{getDateLabel()}</span>

              <ChevronDown
                size={17}
                className={datePickerOpen ? "rotated" : ""}
              />
            </button>

            {datePickerOpen && (
              <div className="audit-date-dropdown">

                <div className="audit-date-dropdown-header">
                  <strong>Select Date Range</strong>

                  <button
                    type="button"
                    onClick={() => setDatePickerOpen(false)}
                    aria-label="Close date picker"
                  >
                    <X size={17} />
                  </button>
                </div>

                <div className="audit-date-inputs">

                  <div className="field">
                    <label htmlFor="audit-start-date">
                      Start Date
                    </label>

                    <input
                      id="audit-start-date"
                      type="date"
                      value={startDate}
                      max={endDate || undefined}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="audit-end-date">
                      End Date
                    </label>

                    <input
                      id="audit-end-date"
                      type="date"
                      value={endDate}
                      min={startDate || undefined}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>

                </div>

                <div className="audit-date-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setStartDate("");
                      setEndDate("");
                    }}
                  >
                    Clear
                  </button>

                  <button
                    type="button"
                    className="audit-date-apply"
                    onClick={() => setDatePickerOpen(false)}
                  >
                    Apply
                  </button>
                </div>

              </div>
            )}

          </div>
        </div>

        {/* RESET */}
        <button
          type="button"
          className="audit-reset-button"
          onClick={resetFilters}
        >
          <RotateCcw size={19} />
          Reset
        </button>

      </section>

      {/* AUDIT TABLE */}
      <section className="audit-table-panel">

        <div className="audit-table-scroll">
          <table className="audit-table">

            <thead>
              <tr>
                <th>When (IST)</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Entity ID</th>
                <th>Reason</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td colSpan="6">
                  <div className="audit-empty-state">

                    <div className="audit-empty-icon">
                      <ClipboardList
                        size={66}
                        strokeWidth={1.8}
                      />
                    </div>

                    <h3>
                      Audit events will appear here when available.
                    </h3>

                  </div>
                </td>
              </tr>
            </tbody>

          </table>
        </div>

      </section>

      {/* READ-ONLY INFORMATION */}
      <div className="audit-info-banner">
        <Info size={25} />
        <span>Read-only activity history.</span>
      </div>

    </div>
  );
}
