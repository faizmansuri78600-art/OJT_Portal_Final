import { useNavigate } from "react-router-dom";
import { Hourglass, ShieldAlert, XCircle } from "lucide-react";
import { Button, Card, PageHeader, StatusBadge } from "../../components/common";
import { useCompany } from "../../components/company/CompanyGate.jsx";
import { PATHS } from "../../routes/paths.js";

// OWNER: Hafsa | Route: /company/pending
// Shown by CompanyGate whenever approvalStatus is not "Approved". The company comes from the gate's cached
// getMyCompany() call: { company: { approvalStatus, rejectReason, companyName, ... }, coordinator }.
const VIEWS = {
  Pending: {
    icon: Hourglass,
    chip: "bg-tint-blue-chip text-tint-blue-icon",
    title: "Your company is waiting for approval",
    text: "The college coordinator is reviewing your registration. You can use the full portal as soon as your company is approved.",
  },
  Rejected: {
    icon: XCircle,
    chip: "bg-tint-pink-chip text-tint-pink-icon",
    title: "Your company registration was rejected",
    text: "Please read the reason below, correct your company details and submit them again.",
  },
  Suspended: {
    icon: ShieldAlert,
    chip: "bg-tint-pink-chip text-tint-pink-icon",
    title: "Your company is suspended",
    text: "You cannot manage opportunities right now. OJTs that are already running continue as planned. Please contact the college coordinator.",
  },
};

export default function ApprovalPending() {
  const navigate = useNavigate();
  const { company, status } = useCompany();
  const view = VIEWS[status] || VIEWS.Pending;
  const Icon = view.icon;

  return (
    <div>
      <PageHeader title="Company approval" subtitle={company?.companyName} />
      <Card className="mx-auto max-w-xl text-center">
        <div className="flex flex-col items-center gap-3 py-4">
          <span className={`grid h-16 w-16 place-items-center rounded-full ${view.chip}`}>
            <Icon size={32} aria-hidden="true" />
          </span>
          <StatusBadge status={status} />
          <h2 className="m-0 text-h3 text-heading">{view.title}</h2>
          <p className="m-0 max-w-md text-sm text-body">{view.text}</p>
          {status === "Rejected" && (
            <div className="w-full rounded-md border border-line bg-surface-alt p-4 text-left">
              <p className="m-0 text-caption text-muted">Reason from the coordinator</p>
              <p className="m-0 mt-1 text-sm text-heading">{company?.rejectReason || "No reason was given."}</p>
            </div>
          )}
          {status === "Rejected" && (
            <Button className="mt-2" onClick={() => navigate(PATHS.COMPANY.COMPANY_PROFILE)}>Edit details and resubmit</Button>
          )}
        </div>
      </Card>
    </div>
  );
}
