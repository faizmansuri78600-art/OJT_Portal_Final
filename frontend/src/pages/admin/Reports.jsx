
import { useMemo, useState } from "react";
import {
  FileText,
  CircleCheck,
  Clock3,
  CircleAlert,
  Search,
  RotateCcw,
  CalendarDays,
  Plus,
  Eye,
  Download,
  Trash2,
  BarChart3,
  Users,
  Building2,
  Activity,
  TrendingUp,
  X,
} from "lucide-react";

import Modal from "../../components/common/Modal.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";

const INITIAL_REPORTS = [
  {
    id: 1,
    title: "OJT Placement Summary",
    type: "Placements",
    generatedBy: "Admin",
    date: "Dec 14, 2026, 11:20 AM",
    dateValue: "2026-12-14",
    status: "Generated",
  },
  {
    id: 2,
    title: "Student Applications Report",
    type: "Applications",
    generatedBy: "Admin",
    date: "Dec 13, 2026, 03:45 PM",
    dateValue: "2026-12-13",
    status: "Generated",
  },
  {
    id: 3,
    title: "Company Participation Report",
    type: "Companies",
    generatedBy: "Admin",
    date: "Dec 12, 2026, 10:05 AM",
    dateValue: "2026-12-12",
    status: "Generated",
  },
  {
    id: 4,
    title: "OJT Progress Report",
    type: "Progress",
    generatedBy: "Admin",
    date: "Dec 10, 2026, 04:30 PM",
    dateValue: "2026-12-10",
    status: "In Progress",
  },
  {
    id: 5,
    title: "System Activity Report",
    type: "Activity",
    generatedBy: "Admin",
    date: "Dec 09, 2026, 09:10 AM",
    dateValue: "2026-12-09",
    status: "Failed",
  },
];

const REPORT_TYPES = [
  "Placements",
  "Applications",
  "Companies",
  "Progress",
  "Activity",
];

const STATISTICS = [
  {
    title: "Total Reports",
    value: "248",
    icon: FileText,
    color: "blue",
  },
  {
    title: "Generated",
    value: "196",
    icon: CircleCheck,
    color: "green",
  },
  {
    title: "In Progress",
    value: "28",
    icon: Clock3,
    color: "yellow",
  },
  {
    title: "Failed",
    value: "24",
    icon: CircleAlert,
    color: "pink",
  },
];

const TYPE_ICONS = {
  Placements: BarChart3,
  Applications: Users,
  Companies: Building2,
  Progress: TrendingUp,
  Activity: Activity,
};

function getTypeClass(type) {
  return `report-type report-type-${type.toLowerCase()}`;
}

function getStatusClass(status) {
  return `report-status report-status-${status
    .toLowerCase()
    .replace(/\s+/g, "-")}`;
}

export default function Reports() {
  const [reports, setReports] = useState(INITIAL_REPORTS);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const [message, setMessage] = useState("");

  const [generateForm, setGenerateForm] = useState({
    title: "",
    type: "Placements",
  });

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase();

    return reports.filter((report) => {
      const matchesSearch =
        !query ||
        report.title.toLowerCase().includes(query) ||
        report.type.toLowerCase().includes(query) ||
        report.date.toLowerCase().includes(query);

      const matchesType =
        !typeFilter || report.type === typeFilter;

      const matchesStatus =
        !statusFilter || report.status === statusFilter;

      const matchesStartDate =
        !startDate || report.dateValue >= startDate;

      const matchesEndDate =
        !endDate || report.dateValue <= endDate;

      return (
        matchesSearch &&
        matchesType &&
        matchesStatus &&
        matchesStartDate &&
        matchesEndDate
      );
    });
  }, [reports, search, typeFilter, statusFilter, startDate, endDate]);

  const pageSize = 5;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredReports.length / pageSize)
  );

  const visibleReports = filteredReports.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("");
    setStatusFilter("");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
    setMessage("");
  };

  const changeFilter = (setter, value) => {
    setter(value);
    setCurrentPage(1);
  };

  const openGenerateModal = () => {
    setGenerateForm({
      title: "",
      type: "Placements",
    });
    setMessage("");
    setShowGenerateModal(true);
  };

  const changeGenerateField = (e) => {
    const { name, value } = e.target;

    setGenerateForm((old) => ({
      ...old,
      [name]: value,
    }));
  };

  const generateReport = (e) => {
    e.preventDefault();

    const title = generateForm.title.trim();

    if (!title) return;

    const now = new Date();

    const newReport = {
      id: Date.now(),
      title,
      type: generateForm.type,
      generatedBy: "Admin",
      date: now.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      dateValue: now.toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata",
      }),
      status: "In Progress",
    };

    setReports((old) => [newReport, ...old]);
    setSearch("");
    setTypeFilter("");
    setStatusFilter("");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
    setShowGenerateModal(false);
    setMessage("Report added to the preview list.");
  };

  const downloadReport = (report) => {
    const rows = [
      ["Report ID", "Report Title", "Report Type", "Generated By", "Date", "Status"],
      [
        report.id,
        report.title,
        report.type,
        report.generatedBy,
        report.date,
        report.status,
      ],
    ];

    const csv = rows
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `report-${report.id}.csv`;
    anchor.click();

    URL.revokeObjectURL(url);
    setMessage("Demo report CSV downloaded.");
  };

  const deleteReport = () => {
    if (!toDelete) return;

    setReports((old) =>
      old.filter((report) => report.id !== toDelete.id)
    );

    setToDelete(null);
    setCurrentPage(1);
    setMessage("Report removed from the preview list.");
  };

  const visiblePageNumbers = [
    1,
    2,
    3,
    4,
    5,
  ];

  return (
    <div className="reports-page">

      {/* PAGE HEADER */}
      <div className="reports-header">
        <div>
          <h2>System Reports</h2>
          <p>View, generate, and download portal reports.</p>
        </div>

        <button
          type="button"
          className="reports-generate-button"
          onClick={openGenerateModal}
        >
          <Plus size={21} />
          Generate Report
        </button>
      </div>

      {/* MESSAGE */}
      {message && (
        <div className="reports-message" role="status">
          <span>{message}</span>

          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <section className="reports-stats">

        {STATISTICS.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className={`reports-stat-card reports-stat-${stat.color}`}
            >
              <div className="reports-stat-icon">
                <Icon size={31} strokeWidth={1.9} />
              </div>

              <div>
                <p>{stat.title}</p>
                <strong>{stat.value}</strong>
              </div>
            </div>
          );
        })}

      </section>

      {/* REPORTS TABLE PANEL */}
      <section className="reports-table-panel">

        {/* FILTERS */}
        <div className="reports-filters">

          <label className="reports-search">
            <Search size={20} />

            <input
              type="search"
              placeholder="Search reports..."
              value={search}
              onChange={(e) =>
                changeFilter(setSearch, e.target.value)
              }
            />
          </label>

          <select
            className="reports-filter-select"
            value={typeFilter}
            onChange={(e) =>
              changeFilter(setTypeFilter, e.target.value)
            }
            aria-label="Filter by report type"
          >
            <option value="">All Report Types</option>

            {REPORT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            className="reports-filter-select"
            value={statusFilter}
            onChange={(e) =>
              changeFilter(setStatusFilter, e.target.value)
            }
            aria-label="Filter by report status"
          >
            <option value="">All Status</option>
            <option value="Generated">Generated</option>
            <option value="In Progress">In Progress</option>
            <option value="Failed">Failed</option>
          </select>

          <div className="reports-date-range">
            <label>
              <CalendarDays size={17} />
              <input
                type="date"
                value={startDate}
                onChange={(e) =>
                  changeFilter(setStartDate, e.target.value)
                }
                aria-label="Start date"
              />
            </label>

            <span>–</span>

            <label>
              <input
                type="date"
                value={endDate}
                onChange={(e) =>
                  changeFilter(setEndDate, e.target.value)
                }
                aria-label="End date"
              />
            </label>
          </div>

          <button
            type="button"
            className="reports-reset-button"
            onClick={resetFilters}
          >
            <RotateCcw size={18} />
            Reset
          </button>

        </div>

        {/* TABLE */}
        <div className="reports-table-scroll">
          <table className="reports-table">

            <thead>
              <tr>
                <th>#</th>
                <th>Report Title</th>
                <th>Report Type</th>
                <th>Generated By</th>
                <th>Generated At</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {visibleReports.map((report, index) => {
                const TypeIcon =
                  TYPE_ICONS[report.type] || FileText;

                return (
                  <tr key={report.id}>

                    <td>
                      {(currentPage - 1) * pageSize + index + 1}
                    </td>

                    <td>
                      <strong className="report-title">
                        {report.title}
                      </strong>
                    </td>

                    <td>
                      <span className={getTypeClass(report.type)}>
                        <TypeIcon size={16} />
                        {report.type}
                      </span>
                    </td>

                    <td>{report.generatedBy}</td>

                    <td className="report-date">
                      {report.date}
                    </td>

                    <td>
                      <span className={getStatusClass(report.status)}>
                        <span />
                        {report.status}
                      </span>
                    </td>

                    <td>
                      <div className="reports-actions">

                        <button
                          type="button"
                          className="report-view-button"
                          title="View report"
                          aria-label={`View ${report.title}`}
                          onClick={() => setSelectedReport(report)}
                        >
                          <Eye size={20} />
                        </button>

                        <button
                          type="button"
                          className="report-download-button"
                          title="Download report"
                          aria-label={`Download ${report.title}`}
                          disabled={report.status !== "Generated"}
                          onClick={() => downloadReport(report)}
                        >
                          <Download size={20} />
                        </button>

                        <button
                          type="button"
                          className="report-delete-button"
                          title="Delete report"
                          aria-label={`Delete ${report.title}`}
                          onClick={() => setToDelete(report)}
                        >
                          <Trash2 size={20} />
                        </button>

                      </div>
                    </td>

                  </tr>
                );
              })}

              {visibleReports.length === 0 && (
                <tr>
                  <td colSpan="7" className="reports-empty">
                    No reports found. Try changing your filters.
                  </td>
                </tr>
              )}

            </tbody>

          </table>
        </div>

        {/* PAGINATION */}
        <div className="reports-pagination">

          <span>
            Showing{" "}
            {filteredReports.length > 0
              ? (currentPage - 1) * pageSize + 1
              : 0}
            {" "}to{" "}
            {Math.min(currentPage * pageSize, filteredReports.length)}
            {" "}of{" "}
            {search || typeFilter || statusFilter || startDate || endDate
              ? filteredReports.length
              : "248"} reports
          </span>

          <div className="reports-pagination-controls">

            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(1)}
              aria-label="First page"
            >
              «
            </button>

            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() =>
                setCurrentPage((page) => Math.max(1, page - 1))
              }
              aria-label="Previous page"
            >
              ‹
            </button>

            {visiblePageNumbers.map((page) => (
              <button
                type="button"
                key={page}
                className={currentPage === page ? "active" : ""}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}

            <span>...</span>

            <button
              type="button"
              onClick={() => setCurrentPage(50)}
              className={currentPage === 50 ? "active" : ""}
            >
              50
            </button>

            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) => Math.min(50, page + 1))
              }
              aria-label="Next page"
            >
              ›
            </button>

            <button
              type="button"
              onClick={() => setCurrentPage(50)}
              aria-label="Last page"
            >
              »
            </button>

          </div>

        </div>

      </section>

      {/* GENERATE REPORT MODAL */}
      {showGenerateModal && (
        <Modal
          open
          title="Generate New Report"
          onClose={() => setShowGenerateModal(false)}
        >
          <form className="reports-form" onSubmit={generateReport}>

            <div className="field">
              <label htmlFor="report-title">
                Report Title *
              </label>

              <input
                id="report-title"
                name="title"
                value={generateForm.title}
                onChange={changeGenerateField}
                placeholder="Enter report title"
                maxLength={120}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="report-type">
                Report Type *
              </label>

              <select
                id="report-type"
                name="type"
                value={generateForm.type}
                onChange={changeGenerateField}
                required
              >
                {REPORT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <p className="hint">
              The report will be added to the preview list with
              In Progress status.
            </p>

            <div className="reports-form-actions">
              <button
                type="button"
                className="btn"
                onClick={() => setShowGenerateModal(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn btn-primary"
              >
                Generate Report
              </button>
            </div>

          </form>
        </Modal>
      )}

      {/* VIEW REPORT MODAL */}
      {selectedReport && (
        <Modal
          open
          title="Report Details"
          onClose={() => setSelectedReport(null)}
        >
          <div className="report-details">
            <h3>{selectedReport.title}</h3>

            <p>
              <strong>Report ID:</strong> {selectedReport.id}
            </p>

            <p>
              <strong>Report Type:</strong> {selectedReport.type}
            </p>

            <p>
              <strong>Generated By:</strong> {selectedReport.generatedBy}
            </p>

            <p>
              <strong>Generated At:</strong> {selectedReport.date}
            </p>

            <p>
              <strong>Status:</strong> {selectedReport.status}
            </p>
          </div>
        </Modal>
      )}

      {/* DELETE CONFIRMATION */}
      {toDelete && (
        <ConfirmDialog
          open
          title="Delete Report?"
          message={`Are you sure you want to delete "${toDelete.title}" from this preview list?`}
          confirmLabel="Delete"
          danger
          onConfirm={deleteReport}
          onClose={() => setToDelete(null)}
        />
      )}

    </div>
  );
}
