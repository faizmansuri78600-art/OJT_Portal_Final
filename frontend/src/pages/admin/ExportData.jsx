
import { useState } from "react";
import {
  Users,
  FileText,
  GraduationCap,
  ClipboardCheck,
  Download,
  Info,
  X,
} from "lucide-react";

// Demonstration data only.
// Replace these records with backend API data when export endpoints are available.

const EXPORT_CONFIG = {
  users: {
    filename: "users-demo.csv",
    headers: ["User ID", "Name", "Email", "Role", "Status"],
    rows: [
      ["USR001", "Demo Student", "student@example.com", "Student", "Active"],
      ["USR002", "Demo Faculty", "faculty@example.com", "Faculty", "Active"],
      ["USR003", "Demo Coordinator", "coordinator@example.com", "CollegeCoordinator", "Active"],
    ],
  },

  applications: {
    filename: "applications-demo.csv",
    headers: [
      "Application ID",
      "Student",
      "Company",
      "Opportunity",
      "Status",
    ],
    rows: [
      ["APP001", "Demo Student", "Demo Company", "Web Developer", "Applied"],
      ["APP002", "Demo Student 2", "Example Technologies", "Data Analyst", "Selected"],
      ["APP003", "Demo Student 3", "Sample Solutions", "Software Intern", "Under Review"],
    ],
  },

  ojt: {
    filename: "ojt-demo.csv",
    headers: [
      "OJT ID",
      "Student",
      "Company",
      "Required Hours",
      "Completed Hours",
      "Status",
    ],
    rows: [
      ["OJT001", "Demo Student", "Demo Company", "120", "80", "Ongoing"],
      ["OJT002", "Demo Student 2", "Example Technologies", "120", "120", "Completed"],
    ],
  },

  evaluations: {
    filename: "evaluations-demo.csv",
    headers: [
      "Evaluation ID",
      "Student",
      "Company",
      "Score",
      "Feedback",
      "Status",
    ],
    rows: [
      ["EVAL001", "Demo Student", "Demo Company", "85", "Good performance", "Finalized"],
      ["EVAL002", "Demo Student 2", "Example Technologies", "90", "Excellent work", "Finalized"],
    ],
  },
};

const EXPORT_CARDS = [
  {
    id: "users",
    title: "Users",
    description:
      "Export portal users data, including roles and status, as a CSV file.",
    icon: Users,
    color: "blue",
  },
  {
    id: "applications",
    title: "Applications",
    description:
      "Export student application data as a CSV file.",
    icon: FileText,
    color: "green",
  },
  {
    id: "ojt",
    title: "OJT",
    description:
      "Export OJT placement data as a CSV file.",
    icon: GraduationCap,
    color: "yellow",
  },
  {
    id: "evaluations",
    title: "Evaluations",
    description:
      "Export OJT evaluation and feedback data as a CSV file.",
    icon: ClipboardCheck,
    color: "purple",
  },
];

// Escape CSV values correctly, including commas and quotation marks.
function escapeCsvValue(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function downloadCsv(exportType) {
  const config = EXPORT_CONFIG[exportType];

  if (!config) {
    throw new Error("Invalid export type.");
  }

  const csvRows = [
    config.headers,
    ...config.rows,
  ];

  const csvContent = csvRows
    .map((row) => row.map(escapeCsvValue).join(","))
    .join("\r\n");

  // UTF-8 BOM helps spreadsheet applications display text correctly.
  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = config.filename;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ExportData() {
  const [message, setMessage] = useState("");

  const handleDownload = (card) => {
    try {
      downloadCsv(card.id);
      setMessage(
        `${card.title} demonstration CSV downloaded successfully. This file contains sample data, not live portal records.`
      );
    } catch {
      setMessage("Unable to download the CSV file. Please try again.");
    }
  };

  return (
    <div className="export-page">

      {/* PAGE HEADER */}
      <div className="export-page-header">
        <div>
          <h2>Export Data</h2>
          <p>Download portal data as CSV files.</p>
        </div>
      </div>

      {/* DOWNLOAD MESSAGE */}
      {message && (
        <div className="export-message" role="status">
          <Info size={19} />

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

      {/* EXPORT CARDS */}
      <section className="export-grid">

        {EXPORT_CARDS.map((card) => {
          const Icon = card.icon;

          return (
            <article
              className={`export-card export-${card.color}`}
              key={card.id}
            >

              <div className="export-icon-section">
                <div className="export-icon-box">
                  <Icon size={57} strokeWidth={1.8} />
                </div>
              </div>

              <div className="export-card-content">

                <h3>{card.title}</h3>

                <p>{card.description}</p>

                <button
                  type="button"
                  className="export-download-button"
                  onClick={() => handleDownload(card)}
                >
                  <Download size={21} />
                  Download CSV
                </button>

              </div>

            </article>
          );
        })}

      </section>

    </div>
  );
}
