import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  PageHeader,
  StatusBadge,
  Tabs,
  Timeline,
} from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { PATHS, buildPath } from "../../routes/paths.js";
import * as studentService from "../../services/studentService.js";
import { getErrorMessage } from "../../services/api.js";
import { idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

const STATUS_TABS = [
  { key: "All", label: "All" },
  { key: "Applied", label: "Applied" },
  { key: "Under Review", label: "Under Review" },
  { key: "Selected", label: "Selected" },
  { key: "Offer Accepted", label: "Offer Accepted" },
  { key: "Rejected", label: "Rejected" },
  { key: "Withdrawn", label: "Withdrawn" },
  { key: "Offer Declined", label: "Offer Declined" },
];

function timelineFor(application) {
  const items = [
    {
      title: "Applied",
      date: formatDateOnly(application.appliedOn),
      done: true,
    },
  ];

  if (application.status !== "Applied") {
    items.push({
      title: application.status,
      date: application.reviewedOn
        ? formatDateOnly(application.reviewedOn)
        : "",
      text: application.rejectReason || "",
      done: true,
    });
  }

  return items;
}

export default function MyApplications() {
  const pagination = usePagination(10);
  const [activeStatus, setActiveStatus] = useState("All");
  const [confirmation, setConfirmation] = useState(null);

  const requestParams = useMemo(() => {
    const params = {
      page: pagination.page,
      limit: pagination.limit,
    };

    if (activeStatus !== "All") {
      params.status = activeStatus;
    }

    return params;
  }, [activeStatus, pagination.page, pagination.limit]);

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(
    () => studentService.getMyApplications(requestParams),
    [requestParams]
  );

  function selectStatus(status) {
    setActiveStatus(status);
    pagination.setPage(1);
  }

  function openConfirmation(action, application) {
    const config = {
      withdraw: {
        title: "Withdraw application?",
        message: `Your application for ${application.opportunity?.title || "this opportunity"} will be withdrawn.`,
        confirmLabel: "Withdraw application",
        danger: true,
      },
      accept: {
        title: "Accept this offer?",
        message:
          "Accepting this offer will withdraw your other open applications. You will then wait for a mentor to be assigned.",
        confirmLabel: "Accept offer",
        danger: false,
      },
      decline: {
        title: "Decline this offer?",
        message: `You are declining the offer for ${application.opportunity?.title || "this opportunity"}.`,
        confirmLabel: "Decline offer",
        danger: true,
      },
    };

    setConfirmation({
      action,
      application,
      ...config[action],
    });
  }

  async function confirmAction() {
    if (!confirmation) return;

    const { action, application } = confirmation;
    const applicationId = idOf(application);

    try {
      let result;

      if (action === "withdraw") {
        result = await studentService.withdrawApplication(applicationId);
        toast.success("Application withdrawn.");
      } else {
        result = await studentService.respondToOffer(applicationId, {
          action,
        });

        if (action === "accept") {
          toast.success(
            result?.nextStep || "Offer accepted. Waiting for mentor assignment."
          );
        } else {
          toast.success("Offer declined.");
        }
      }

      setConfirmation(null);
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const toast = useToast();

  const columns = [
    {
      key: "opportunity",
      header: "Opportunity",
      render: (application) => (
        <div className="min-w-40">
          <Link
            to={buildPath(PATHS.STUDENT.OPPORTUNITY_DETAILS, {
              id: application.opportunity?.id,
            })}
            className="font-semibold text-link"
          >
            {application.opportunity?.title || "Opportunity"}
          </Link>
          {application.opportunity?.location && (
            <p className="mb-0 mt-1 text-caption text-muted">
              {application.opportunity.location}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "company",
      header: "Company",
      render: (application) => application.company?.name || "—",
    },
    {
      key: "appliedOn",
      header: "Applied on",
      render: (application) => formatDateOnly(application.appliedOn),
    },
    {
      key: "status",
      header: "Status",
      render: (application) => (
        <div className="flex flex-col items-start gap-2">
          <StatusBadge status={application.status} />
          {application.status === "Selected" && application.offerExpiresOn && (
            <span className="text-caption text-muted">
              Offer valid until {formatDateOnly(application.offerExpiresOn)}
            </span>
          )}
          {application.offerExpired && (
            <StatusBadge status="Expired" />
          )}
          {application.status === "Rejected" && application.rejectReason && (
            <span className="max-w-56 text-caption text-muted">
              {application.rejectReason}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "timeline",
      header: "Timeline",
      className: "min-w-48",
      render: (application) => (
        <Timeline items={timelineFor(application)} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (application) => (
        <div className="flex min-w-28 flex-col items-start gap-2">
          {application.canWithdraw && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openConfirmation("withdraw", application)}
            >
              Withdraw
            </Button>
          )}

          {application.canRespond && (
            <>
              <Button
                size="sm"
                onClick={() => openConfirmation("accept", application)}
              >
                Accept
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => openConfirmation("decline", application)}
              >
                Decline
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="My Applications"
        subtitle="Track your applications and respond to any offers."
      />

      <Tabs
        tabs={STATUS_TABS}
        active={activeStatus}
        onChange={selectStatus}
      />

      <Card>
        <DataTable
          columns={columns}
          rows={data?.items || []}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle={
            activeStatus === "All"
              ? "No applications yet"
              : `No ${activeStatus} applications`
          }
          emptyText="Applications you submit will appear here."
          page={data?.page}
          limit={data?.limit}
          total={data?.total}
          onPageChange={pagination.setPage}
        />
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