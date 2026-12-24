import { useEffect, useState } from "react";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { Download } from "lucide-react";
import { Button, Card, PageHeader, useToast } from "../../components/common";
import { exportData } from "../../services/adminService.js";

export default function ExportData() {
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const download = async (type) => {
    setBusy(type);
    try {
      const url = URL.createObjectURL(await exportData(type));
      const link = Object.assign(document.createElement("a"), { href: url, download: `${type}.csv` });
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) { toast.error(getErrorMessage(err, "Export failed. Please try again.")); }
    finally { setBusy(""); }
  };
  return (<>
    <PageHeader title="Export Data" />
    <div className="grid gap-4 sm:grid-cols-2">
      {[["users", "Users"], ["applications", "Applications"], ["ojt", "OJT"], ["evaluations", "Evaluations"]].map(([type, label]) =>
        <Card key={type} title={label}><Button icon={Download} loading={busy === type} disabled={Boolean(busy)} onClick={() => download(type)}>Download CSV</Button></Card>)}
    </div>
  </>);
}
