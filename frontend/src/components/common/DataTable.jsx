import DataState from "./StateBox.jsx";
import Pagination from "./Pagination.jsx";
import { cn } from "../../utils/cn.js";
import { idOf } from "../../utils/data.js";

// ONE table for every module. Handles loading, error, empty and pagination.
// Row key: uses row.id or row._id automatically (see utils/data.js). Pass rowKey only for another field.
// columns: [{ key: "name", header: "Name", render?: (row) => node, align?: "right", className?: "..." }]
// <DataTable columns={cols} rows={data?.items} loading={loading} error={error} onRetry={reload}
//            page={data?.page} limit={data?.limit} total={data?.total} onPageChange={setPage} emptyTitle="No students" />
export default function DataTable({ columns, rows = [], rowKey, loading, error, onRetry, emptyTitle = "No records found", emptyText, page, limit, total, onPageChange }) {
  return (
    <div>
      <DataState loading={loading} error={error} onRetry={onRetry} empty={!rows || rows.length === 0} emptyTitle={emptyTitle} emptyText={emptyText}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>{columns.map((c) => <th key={c.key} className={cn(c.align === "right" && "text-right")}>{c.header}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={(rowKey ? row[rowKey] : idOf(row)) ?? i}>
                  {columns.map((c) => (
                    <td key={c.key} className={cn(c.align === "right" && "text-right", c.className)}>
                      {c.render ? c.render(row) : row[c.key] ?? "-"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DataState>
      {onPageChange && !loading && !error && <Pagination page={page} limit={limit} total={total} onChange={onPageChange} />}
    </div>
  );
}
