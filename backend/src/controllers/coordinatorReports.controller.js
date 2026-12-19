const service = require("../services/coordinatorReports.service");
const { toCsv, writePdf } = require("../utils/reportExport");
const { todayIST } = require("../utils/dates");
const { ok } = require("../utils/response");

// "department=BCA, status=Ongoing" - printed on the PDF so the reader knows what was filtered.
function describeFilters(filters) {
  const parts = Object.entries(filters)
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => k + "=" + v);
  return parts.length ? parts.join(", ") : "none";
}

async function getReport(req, res, next) {
  try {
    const { format, page, limit, ...filters } = req.query;
    const { rows, summary } = await service.buildReport(filters, { forExport: format !== "json" });
    const fileDate = todayIST();

    if (format === "csv") {
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="ojt-report-' + fileDate + '.csv"');
      return res.send(toCsv(rows));
    }

    if (format === "pdf") {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="ojt-report-' + fileDate + '.pdf"');
      return writePdf(res, {
        title: "OJT Report",
        generatedOn: fileDate,
        filters: describeFilters(filters),
        summary,
        rows,
      });
    }

    const items = rows.slice((page - 1) * limit, page * limit);
    return ok(res, { summary, items, page, limit, total: rows.length }, "Report loaded");
  } catch (err) {
    return next(err);
  }
}

module.exports = { getReport };
