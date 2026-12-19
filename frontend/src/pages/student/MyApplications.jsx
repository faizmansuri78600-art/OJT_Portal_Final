import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  MapPin,
} from "lucide-react";
import {
  Button,
  Card,
  ConfirmDialog,
  DataState,
  PageHeader,
  Pagination,
  StatusBadge,
  Tabs,
  useToast,
} from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { PATHS, buildPath } from "../../routes/paths.js";
import * as studentService from "../../services/studentService.js";
import { getErrorMessage } from "../../services/api.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

const STATUS_TABS = [
  "All",
  "Applied",
  "Under Review",
  "Selected",
  "Offer Accepted",
  "Rejected",
  "Withdrawn",
  "Offer Declined",
].map((status) => ({ key: status, label: status }));

export default function MyApplications() {
  const toast = useToast();
  const pagination = usePagination(10);
  const [activeStatus, setActiveStatus] = useState("All");
  const [confirmation, setConfirmation] = useState(null);

  const params = useMemo(() => {
    const query = { page: pagination.page, limit: pagination.limit };
    if (activeStatus !== "All") query.status = activeStatus;
    return query;
  }, [activeStatus, pagination.page, pagination.limit]);

  const { data, loading, error, reload } = useFetch(
    () => studentService.getMyApplications(params),
    [params]
  );

  const applications = asItems(data);

  function selectStatus(status) {
    setActiveStatus(status);
    pagination.setPage(1);
  }

  function askAction(action, application) {
    const title =
      action === "withdraw"
        ? "Withdraw application?"
        : action === "accept"
          ? "Accept this offer?"
          : "Decline this offer?";

    const message =
      action === "accept"
        ? "Accepting this offer withdraws your other open applications."
        : `Confirm this action for ${
            application.opportunity?.title || "this opportunity"
          }.`;

    setConfirmation({
      action,
      application,
      title,
      message,
      confirmLabel:
        action === "withdraw"
          ? "Withdraw"
          : action === "accept"
            ? "Accept offer"
            : "Decline offer",
      danger: action !== "accept",
    });
  }

  async function confirmAction() {
    if (!confirmation) return;

    const { action, application } = confirmation;
    try {
      if (action === "withdraw") {
        await studentService.withdrawApplication(idOf(application));
        toast.success("Application withdrawn.");
      } else {
        await studentService.respondToOffer(idOf(application), { action });
        toast.success(
          action === "accept" ? "Offer accepted." : "Offer declined."
        );
      }

      setConfirmation(null);
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div>
      <PageHeader
        title="My Applications"
        subtitle="Track your OJT applications and respond to offers."
      />

      <Tabs
        tabs={STATUS_TABS}
        active={activeStatus}
        onChange={selectStatus}
      />

      <Card>
        {!loading && !error && data && (
          <p className="mb-4 text-sm text-muted" aria-live="polite">
            {data.total}{" "}
            {data.total === 1 ? "application" : "applications"}
          </p>
        )}

        <DataState
          loading={loading}
          error={error}
          onRetry={reload}
          empty={applications.length === 0}
          emptyIcon={FileText}
          emptyTitle={
            activeStatus === "All"
              ? "No applications yet"
              : `No ${activeStatus} applications`
          }
          emptyText="Applications you submit will appear here."
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-section-head text-sm font-semibold text-heading">
                  <th className="px-3 py-3">Opportunity</th>
                  <th className="px-3 py-3">Company</th>
                  <th className="px-3 py-3">Applied on</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr
                    key={idOf(application)}
                    className="border-b border-line last:border-0"
                  >
                    <td className="min-w-52 px-3 py-4">
                      <Link
                        to={buildPath(PATHS.STUDENT.OPPORTUNITY_DETAILS, {
                          id: application.opportunity?.id,
                        })}
                        className="font-semibold text-link hover:underline"
                      >
                        {application.opportunity?.title || "Opportunity"}
                      </Link>
                      {application.opportunity?.location && (
                        <p className="mb-0 mt-1 flex items-center gap-1 text-caption text-muted">
                          <MapPin size={13} aria-hidden="true" />
                          {application.opportunity.location}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-4 text-sm text-body">
                      {application.company?.name || "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-body">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays
                          size={15}
                          className="text-link"
                          aria-hidden="true"
                        />
                        {formatDateOnly(application.appliedOn)}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex flex-col items-start gap-2">
                        <StatusBadge status={application.status} />
                        {application.offerExpired && (
                          <span className="text-caption text-muted">
                            Offer expired
                          </span>
                        )}
                        {application.status === "Selected" &&
                          application.offerExpiresOn && (
                            <span className="text-caption text-muted">
                              Expires{" "}
                              {formatDateOnly(application.offerExpiresOn)}
                            </span>
                          )}
                        {application.status === "Rejected" &&
                          application.rejectReason && (
                            <span className="max-w-48 text-caption text-muted">
                              {application.rejectReason}
                            </span>
                          )}
                      </div>
                    </td>
                    <td className="min-w-36 px-3 py-4">
                      <div className="flex flex-wrap gap-2">
                        {application.canWithdraw && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              askAction("withdraw", application)
                            }
                          >
                            Withdraw
                          </Button>
                        )}
                        {application.canRespond && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => askAction("accept", application)}
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => askAction("decline", application)}
                            >
                              Decline
                            </Button>
                          </>
                        )}
                        {!application.canWithdraw &&
                          !application.canRespond && (
                            <span className="text-caption text-muted">
                              No action available
                            </span>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataState>

        {data && !loading && !error && (
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            onChange={pagination.setPage}
          />
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={confirmation?.title}
        message={confirmation?.message}
        confirmLabel={confirmation?.confirmLabel}
        danger={confirmation?.danger}
        onClose={() => setConfirmation(null)}
        onConfirm={confirmAction}
      />
    </div>
  );
}