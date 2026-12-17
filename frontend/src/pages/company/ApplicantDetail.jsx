import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, FileText, GraduationCap, SearchCheck, X } from "lucide-react";
import { AlertBanner, Button, ConfirmDialog, DataState, PageHeader, SectionCard, StatusBadge, useToast } from "../../components/common";
import { openCompanyFile } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/applications/:id
// Real backend: GET /company/applications/:id -> application doc + student{name,rollNumber,department,year,cgpa,phone,skills[],resumeUrl}
//   + opportunity{title,seats,seatsFilled,status,lastDate}.   resumeUrl is a stored path: opened through the private file route.
// PATCH /company/applications/:id/status  { status, reason? }  Allowed moves (server checks again):
//   Applied -> Under Review | Rejected      Under Review -> Selected | Rejected
// Reject needs a reason (3 to 500 characters). Select answers 409 SEATS_FULL when all seats are taken.
const NEXT = { Applied: ["review", "reject"], "Under Review": ["select", "reject"] };

function Row({ label, children }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 border-b border-line py-2.5 last:border-b-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="m-0 text-sm font-semibold text-heading">{children ?? "-"}</dd>
    </div>
  );
}

export default function ApplicantDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: app, loading, error, reload } = useFetch(() => companyService.getApplication(id), [id]);
  const [dialog, setDialog] = useState(null); // "select" | "reject"
  const [busy, setBusy] = useState(false);

  const student = app?.student;
  const opp = app?.opportunity;
  const actions = NEXT[app?.status] || [];
  const seatsFull = opp ? (opp.seatsFilled ?? 0) >= (opp.seats ?? 0) : false;

  const move = async (body, okMessage) => {
    setBusy(true);
    try {
      await companyService.changeApplicationStatus(id, body);
      toast.success(okMessage);
      setDialog(null);
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const openResume = async () => {
    try { await openCompanyFile(student?.resumeUrl); } catch (err) { toast.error(getErrorMessage(err, "Could not open the resume.")); }
  };

  return (
    <div>
      <PageHeader title="Applicant Detail" subtitle={student?.name}
        actions={<Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(PATHS.COMPANY.APPLICATIONS)}>Back to applications</Button>} />
      <DataState loading={loading} error={error} onRetry={reload} empty={!app} emptyIcon={FileText} emptyTitle="Application not found">
        {app && (
          <div className="grid gap-5 lg:grid-cols-2">
            <SectionCard icon={GraduationCap} title="Student">
              <dl className="m-0">
                <Row label="Name">{student?.name}</Row>
                <Row label="Roll number">{student?.rollNumber}</Row>
                <Row label="Department">{student?.department}</Row>
                <Row label="Year">{student?.year}</Row>
                <Row label="CGPA">{student?.cgpa}</Row>
                <Row label="Phone">{student?.phone}</Row>
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                {(student?.skills || []).map((s) => <span key={s} className="rounded-pill bg-tint-blue-chip px-3 py-1 text-caption text-tint-blue-icon">{s}</span>)}
                {!student?.skills?.length && <span className="text-sm text-muted">No skills listed.</span>}
              </div>
              <Button className="mt-4" size="sm" variant="secondary" icon={FileText} disabled={!student?.resumeUrl} onClick={openResume}>View resume</Button>
            </SectionCard>

            <SectionCard icon={FileText} title="Application" actions={<StatusBadge status={app.status} />}>
              <dl className="m-0">
                <Row label="Opportunity">{opp?.title}</Row>
                <Row label="Seats (filled / total)">{`${opp?.seatsFilled ?? 0} / ${opp?.seats ?? 0}`}</Row>
                <Row label="Applied on">{formatDateOnly(app.appliedOn)}</Row>
                <Row label="Reviewed on">{app.reviewedOn ? formatDateOnly(app.reviewedOn) : "-"}</Row>
                {app.offerExpiresOn && <Row label="Offer valid until">{formatDateOnly(app.offerExpiresOn)}</Row>}
                {app.rejectReason && <Row label="Reject reason">{app.rejectReason}</Row>}
              </dl>
              <div className="mt-3">
                <p className="m-0 text-caption text-muted">Cover note</p>
                <p className="m-0 mt-1 whitespace-pre-line text-sm text-body">{app.coverNote || "The student did not add a cover note."}</p>
              </div>

              <div className="mt-5 border-t border-line pt-4">
                {actions.length === 0 ? (
                  <AlertBanner tone="info">No further action is possible. This application is {app.status}.</AlertBanner>
                ) : (
                  <>
                    {actions.includes("select") && seatsFull && <div className="mb-3"><AlertBanner tone="warning">All seats of this opportunity are filled. Increase the seats in Edit Opportunity before selecting.</AlertBanner></div>}
                    <div className="flex flex-wrap gap-3">
                      {actions.includes("review") && <Button icon={SearchCheck} loading={busy} onClick={() => move({ status: "Under Review" }, "Moved to Under Review")}>Mark Under Review</Button>}
                      {actions.includes("select") && <Button icon={Check} disabled={seatsFull || busy} onClick={() => setDialog("select")}>Select student</Button>}
                      {actions.includes("reject") && <Button variant="danger" icon={X} disabled={busy} onClick={() => setDialog("reject")}>Reject</Button>}
                    </div>
                  </>
                )}
              </div>
            </SectionCard>
          </div>
        )}
      </DataState>

      <ConfirmDialog open={dialog === "select"} title="Select student" confirmLabel="Select"
        message={`Select ${student?.name || "this student"} for "${opp?.title || "this opportunity"}"? They will receive an offer and must accept it before it expires.`}
        onConfirm={() => move({ status: "Selected" }, "Student selected. The offer has been sent.")} onClose={() => setDialog(null)} />
      <ConfirmDialog open={dialog === "reject"} title="Reject application" danger needReason confirmLabel="Reject"
        message="The student will be notified with your reason."
        onConfirm={(reason) => (reason.length > 500 ? toast.error("Reason can be at most 500 characters.") : move({ status: "Rejected", reason }, "Application rejected"))}
        onClose={() => setDialog(null)} />
    </div>
  );
}
