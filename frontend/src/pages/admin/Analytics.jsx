
import { useState } from "react";
import {
  Users,
  Building2,
  BriefcaseBusiness,
  CalendarCheck,
  Search,
  Download,
  Info,
  CalendarDays,
  ChevronDown,
} from "lucide-react";

// Analytics preview data.
// Actual counts will be connected when the backend analytics API is implemented.

const statistics = [
  {
    title: "Total Students",
    value: "—",
    icon: Users,
    color: "blue",
  },
  {
    title: "Total Companies",
    value: "—",
    icon: Building2,
    color: "teal",
  },
  {
    title: "Total Applications",
    value: "—",
    icon: BriefcaseBusiness,
    color: "purple",
  },
  {
    title: "Total Placements",
    value: "—",
    icon: CalendarCheck,
    color: "green",
  },
];

const departments = [
  { name: "Dept A", placements: 22, applications: 52 },
  { name: "Dept B", placements: 34, applications: 74 },
  { name: "Dept C", placements: 47, applications: 96 },
  { name: "Dept D", placements: 62, applications: 118 },
];

const companies = [
  { name: "Company A", width: "92%" },
  { name: "Company B", width: "63%" },
  { name: "Company C", width: "46%" },
  { name: "Company D", width: "29%" },
];

export default function Analytics() {
  const [dateRange, setDateRange] = useState("");
  const [notice, setNotice] = useState("");

  const handleExport = () => {
    setNotice(
      "Analytics export will be available when live analytics data is connected."
    );
  };

  return (
    <div className="analytics-page">

      {/* PAGE HEADER */}
      <div className="analytics-header">
        <div>
          <h2>Analytics</h2>
          <p>Portal performance and OJT insights.</p>
        </div>

        <div className="analytics-header-actions">

          <label className="analytics-date-select">
            <CalendarDays size={19} />

            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              aria-label="Select analytics date range"
            >
              <option value="">Select date range...</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
              <option value="3months">Last 3 Months</option>
              <option value="6months">Last 6 Months</option>
              <option value="year">This Year</option>
              <option value="all">All Time</option>
            </select>

            <ChevronDown size={17} className="analytics-select-arrow" />
          </label>

          <button
            type="button"
            className="analytics-export-button"
            onClick={handleExport}
          >
            <Download size={19} />
            Export
          </button>

        </div>
      </div>

      {/* EXPORT INFORMATION */}
      {notice && (
        <div className="analytics-message" role="status">
          <Info size={17} />
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Close message"
          >
            ×
          </button>
        </div>
      )}

      {/* STATISTICS CARDS */}
      <section className="analytics-stats">

        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              className={`analytics-stat-card analytics-stat-${item.color}`}
              key={item.title}
            >
              <div className="analytics-stat-icon">
                <Icon size={32} strokeWidth={1.9} />
              </div>

              <div className="analytics-stat-info">
                <span>{item.title}</span>
                <strong>{item.value}</strong>
              </div>
            </div>
          );
        })}

      </section>

      {/* ANALYTICS CHARTS */}
      <section className="analytics-charts">

        {/* PLACEMENTS BY DEPARTMENT */}
        <div className="analytics-panel department-panel">

          <div className="analytics-panel-heading">
            <h3>Placements by Department</h3>
          </div>

          <div className="department-chart">

            <div className="department-y-label">
              Count
            </div>

            <div className="department-chart-main">

              <div className="department-plot">

                <div className="department-y-axis">
                  {["—", "—", "—", "—", "—"].map((item, index) => (
                    <span key={index}>{item}</span>
                  ))}
                </div>

                <div className="department-bars-area">

                  <div className="department-grid-lines">
                    {[0, 1, 2, 3, 4].map((line) => (
                      <span key={line} />
                    ))}
                  </div>

                  <div className="department-bars">
                    {departments.map((department) => (
                      <div
                        className="department-bar-group"
                        key={department.name}
                      >
                        <div className="department-bar-pair">

                          <span
                            className="department-bar bar-placement"
                            style={{
                              height: `${department.placements}%`,
                            }}
                          />

                          <span
                            className="department-bar bar-application"
                            style={{
                              height: `${department.applications}%`,
                            }}
                          />

                        </div>

                        <span className="department-name">
                          {department.name}
                        </span>
                      </div>
                    ))}
                  </div>

                </div>

              </div>

              <div className="department-legend">

                <span>
                  <i className="legend-square legend-placement" />
                  Placements
                </span>

                <span>
                  <i className="legend-square legend-application" />
                  Applications
                </span>

              </div>

            </div>
          </div>

        </div>

        {/* PLACEMENTS BY COMPANY */}
        <div className="analytics-panel company-panel">

          <div className="analytics-panel-heading">
            <h3>Placements by Company</h3>
          </div>

          <div className="company-chart">

            <div className="company-bars">

              {companies.map((company) => (
                <div className="company-bar-row" key={company.name}>

                  <span className="company-label">
                    {company.name}
                  </span>

                  <div className="company-bar-track">
                    <span
                      className="company-bar-fill"
                      style={{ width: company.width }}
                    />
                  </div>

                </div>
              ))}

            </div>

            <div className="company-axis">
              <span>—</span>
              <span>—</span>
              <span>—</span>
              <span>—</span>
              <span>—</span>
            </div>

            <div className="company-axis-title">
              Count
            </div>

          </div>

        </div>

        {/* PLACEMENT RATIO */}
        <div className="analytics-panel ratio-panel">

          <div className="analytics-panel-heading">
            <h3>Placement to Application Ratio</h3>
          </div>

          <div className="ratio-chart">

            <div className="ratio-donut-wrap">

              <div className="ratio-donut">
                <div className="ratio-donut-center">
                  <strong>—</strong>
                  <span>Placement<br />Ratio</span>
                </div>
              </div>

            </div>

            <div className="ratio-legend">

              <div className="ratio-legend-item">
                <i className="ratio-dot ratio-blue" />
                <span>Placements</span>
                <strong>—</strong>
              </div>

              <div className="ratio-legend-item">
                <i className="ratio-dot ratio-cyan" />
                <span>Applications</span>
                <strong>—</strong>
              </div>

            </div>

          </div>

        </div>

      </section>

      {/* INFORMATION MESSAGE */}
      <div className="analytics-info-banner">
        <Info size={25} />
        <span>
          Analytics data will appear when connected data is available.
        </span>
      </div>

    </div>
  );
}
