
import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  CircleX,
  Clock3,
  Eye,
  FilePlus2,
  Pencil,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  Button,
  Card,
  DataState,
  DataTable,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  StatCard,
  StatusBadge,
  useToast,
} from "../../components/common/index.js";

import useFetch from "../../hooks/useFetch.js";

import {
  createDiary,
  getMyDiaries,
} from "../../services/studentActivityService.js";

import { getErrorMessage } from "../../services/api.js";
import { PATHS, buildPath } from "../../routes/paths.js";
import { formatDateOnly } from "../../utils/formatDate.js";

const PAGE_SIZE = 8;

const EDITABLE_STATUSES = [
  "Draft",
  "Changes Requested",
];

function formatDuration(from, to) {
  if (!from || !to) return "—";

  return `${formatDateOnly(from)} – ${formatDateOnly(to)}`;
}

function formatSummary(row) {
  return (
    row.workCompleted ||
    row.taskAssigned ||
    "—"
  );
}

function formatSubmittedDate(value) {
  if (!value) return "—";

  return formatDateOnly(value);
}

function getDiaryStatus(row) {
  return row?.status || "Not Submitted";
}

export default function WeeklyDiary() {
  const toast = useToast();

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => getMyDiaries());

  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState(null);

  const [taskAssigned, setTaskAssigned] = useState("");
  const [taskError, setTaskError] = useState("");

  const [saving, setSaving] = useState(false);

  const placement = data?.placement ?? null;

  const diaries = Array.isArray(data?.items)
    ? data.items
    : [];

  const missingWeeks = Array.isArray(data?.missingWeeks)
    ? data.missingWeeks
    : [];

  const currentWeekNumber = Number(
    data?.currentWeekNumber || 0
  );

  // Existing records indexed by week number.
  const diaryByWeek = useMemo(() => {
    const result = new Map();

    diaries.forEach((diary) => {
      result.set(Number(diary.weekNumber), diary);
    });

    return result;
  }, [diaries]);

  // Statistics are derived only from actual backend records.
  const submittedCount = diaries.filter(
    (row) =>
      row.status === "Submitted" ||
      row.status === "Approved"
  ).length;

  const inProgressCount = diaries.filter(
    (row) =>
      EDITABLE_STATUSES.includes(row.status)
  ).length;

  const notSubmittedCount = missingWeeks.length;

  const totalWeeks = currentWeekNumber;

  const progressPercentage =
    totalWeeks > 0
      ? Math.round((submittedCount / totalWeeks) * 100)
      : 0;

  const isOngoing =
    placement?.status === "Ongoing";

  const canCreate =
    isOngoing && missingWeeks.length > 0;

  // Combine actual diary records and backend-provided missing weeks.
  // Missing weeks are represented as derived rows, not sample data.
  const allRows = useMemo(() => {
    const existingRows = diaries.map((row) => ({
      ...row,
      rowKey: `diary-${row.weekNumber}`,
      isMissing: false,
    }));

    const missingRows = missingWeeks
      .filter((week) => !diaryByWeek.has(Number(week)))
      .map((week) => ({
        weekNumber: Number(week),
        rowKey: `missing-${week}`,
        isMissing: true,
        status: "Not Submitted",
      }));

    return [
      ...existingRows,
      ...missingRows,
    ].sort(
      (a, b) => Number(a.weekNumber) - Number(b.weekNumber)
    );
  }, [diaries, missingWeeks, diaryByWeek]);

  const totalPages = Math.max(
    1,
    Math.ceil(allRows.length / PAGE_SIZE)
  );

  const visibleRows = allRows.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  // Open the create modal for a particular missing week.
  const openCreate = (weekNumber) => {
    if (!canCreate) {
      toast.error(
        "New diary entries are available only during an ongoing OJT placement."
      );
      return;
    }

    setSelectedWeek(Number(weekNumber));
    setTaskAssigned("");
    setTaskError("");
    setCreateOpen(true);
  };

  const closeCreate = () => {
    if (saving) return;

    setCreateOpen(false);
    setSelectedWeek(null);
    setTaskAssigned("");
    setTaskError("");
  };

  // Create draft using the existing backend service.
  const handleCreate = async (event) => {
    event.preventDefault();

    const task = taskAssigned.trim();

    if (task.length < 3) {
      setTaskError(
        "Task assigned must contain at least 3 characters."
      );
      return;
    }

    if (task.length > 1000) {
      setTaskError(
        "Task assigned cannot exceed 1000 characters."
      );
      return;
    }

    if (
      !selectedWeek ||
      !missingWeeks.includes(selectedWeek)
    ) {
      toast.error(
        "This week is no longer available. Please refresh the page."
      );
      return;
    }

    setSaving(true);
    setTaskError("");

    try {
      await createDiary({
        weekNumber: selectedWeek,
        taskAssigned: task,
      });

      toast.success(
        `Week ${selectedWeek} diary created successfully.`
      );

      setCreateOpen(false);
      setSelectedWeek(null);
      setTaskAssigned("");

      // Reload actual backend data.
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "weekNumber",
      header: "Week",

      render: (row) => (
        <span className="whitespace-nowrap font-bold text-heading">
          Week {row.weekNumber}
        </span>
      ),
    },

    {
      key: "duration",
      header: "Duration",

      render: (row) => (
        <div className="flex min-w-36 items-center gap-2 text-sm text-body">
          <CalendarDays
            size={16}
            className="shrink-0 text-muted"
          />

          {row.isMissing
            ? "—"
            : formatDuration(row.weekFrom, row.weekTo)}
        </div>
      ),
    },

    {
      key: "summary",
      header: "Summary",

      className: "min-w-44",

      render: (row) => (
        <span className="line-clamp-2 text-sm text-body">
          {row.isMissing
            ? "—"
            : formatSummary(row)}
        </span>
      ),
    },

    {
      key: "status",
      header: "Status",

      render: (row) => (
        <StatusBadge
          status={getDiaryStatus(row)}
        />
      ),
    },

    {
      key: "submittedOn",
      header: "Submitted On",

      render: (row) => (
        <span className="whitespace-nowrap text-sm text-body">
          {row.isMissing
            ? "—"
            : formatSubmittedDate(row.submittedOn)}
        </span>
      ),
    },

    {
      key: "action",
      header: "Action",

      render: (row) => {
        if (row.isMissing) {
          return (
            <Button
              size="sm"
              variant="secondary"
              icon={FilePlus2}
              disabled={!canCreate}
              onClick={() => openCreate(row.weekNumber)}
            >
              Add Entry
            </Button>
          );
        }

        const editable = row.canEdit;

        return (
          <Link
            to={buildPath(
              PATHS.STUDENT.DIARY_ENTRY,
              { weekNo: row.weekNumber }
            )}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-sm font-semibold text-link no-underline hover:bg-surface-alt"
            aria-label={`${editable ? "Continue" : "View"} week ${row.weekNumber}`}
          >
            {editable ? (
              <>
                <Pencil size={15} />
                Continue
              </>
            ) : (
              <>
                <Eye size={15} />
                View
              </>
            )}
          </Link>
        );
      },
    },
  ];

  return (
    <div className="grid gap-5">

      {/* Page heading */}
      <PageHeader
        title="Weekly Diary"
        subtitle="Manage and track your weekly OJT diary, record your work and learning progress."
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!data}
        emptyIcon={BookOpen}
        emptyTitle="Weekly diary unavailable"
        emptyText="Your weekly diary information could not be loaded."
      >

        {!placement ? (
          <Card>
            <div className="state-box">
              <BookOpen
                size={36}
                className="text-muted"
              />

              <p className="m-0 font-semibold text-heading">
                No OJT placement found
              </p>

              <p className="m-0 text-sm text-muted">
                Weekly diary information will appear after your placement is assigned.
              </p>
            </div>
          </Card>
        ) : (
          <>

            {/* Four statistics */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

              <StatCard
                label="Total Weeks"
                value={totalWeeks}
                icon={CalendarDays}
                tone="blue"
              />

              <StatCard
                label="Submitted"
                value={submittedCount}
                icon={CheckCircle2}
                tone="green"
              />

              <StatCard
                label="In Progress"
                value={inProgressCount}
                icon={Clock3}
                tone="purple"
              />

              <StatCard
                label="Not Submitted"
                value={notSubmittedCount}
                icon={CircleX}
                tone="pink"
              />

            </div>

            {/* OJT progress */}
            <Card>
              <div className="grid items-center gap-4 md:grid-cols-[auto_1fr]">

                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-tint-blue-chip text-tint-blue-icon">
                    <Target size={25} />
                  </div>

                  <div>
                    <h3 className="m-0 text-lg font-bold text-heading">
                      OJT Progress
                    </h3>

                    <p className="m-0 text-sm text-muted">
                      Your weekly diary submission progress.
                    </p>
                  </div>
                </div>

                <div className="min-w-0">
                  <ProgressBar
                    value={submittedCount}
                    max={totalWeeks || 1}
                    label=""
                    showText={false}
                  />

                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm font-semibold text-heading">
                    <span>
                      {submittedCount} / {totalWeeks} Weeks
                    </span>

                    <span>
                      {progressPercentage}%
                    </span>
                  </div>
                </div>

              </div>
            </Card>

            {/* Weekly diary table */}
            <Card>

              <div className="mb-5 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">

                <div className="flex items-center gap-3">
                  <BookOpen
                    size={25}
                    className="text-heading"
                  />

                  <h2 className="m-0 text-xl font-bold text-heading">
                    My Weekly Diary
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">

                  <div className="rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-body">
                    OJT Period:{" "}
                    <strong className="text-heading">
                      {formatDuration(
                        placement.startDate,
                        placement.endDate
                      )}
                    </strong>
                  </div>

                  <Button
                    icon={FilePlus2}
                    onClick={() => {
                      const nextWeek = missingWeeks
                        .map(Number)
                        .filter((week) => week > 0)
                        .sort((a, b) => a - b)[0];

                      if (nextWeek) openCreate(nextWeek);
                    }}
                    disabled={!canCreate}
                  >
                    Create Diary Entry
                  </Button>

                </div>
              </div>

              <DataTable
                columns={columns}
                rows={visibleRows}
                rowKey="rowKey"
                emptyTitle="No weekly diary entries"
                emptyText="Your weekly diary entries will appear here."
                page={page}
                limit={PAGE_SIZE}
                total={allRows.length}
                onPageChange={setPage}
              />

            </Card>

          </>
        )}

      </DataState>

      {/* Create diary modal */}
      <Modal
        open={createOpen}
        title={`Create Week ${selectedWeek ?? ""} Diary`}
        onClose={closeCreate}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeCreate}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button
              onClick={handleCreate}
              loading={saving}
              disabled={saving || !canCreate}
            >
              Create Diary Entry
            </Button>
          </>
        }
      >

        <form
          onSubmit={handleCreate}
          className="grid gap-3"
        >

          <div className="rounded-lg border border-line bg-surface-alt p-3 text-sm text-body">
            Selected week:

            <strong className="ml-1 text-heading">
              Week {selectedWeek}
            </strong>
          </div>

          <Input
            label="Task Assigned"
            required
            minLength={3}
            maxLength={1000}
            value={taskAssigned}
            onChange={(event) => {
              setTaskAssigned(event.target.value);

              if (taskError) {
                setTaskError("");
              }
            }}
            error={taskError}
            placeholder="Enter the task assigned by your company or mentor"
            disabled={saving}
          />

          <p className="m-0 text-xs text-muted">
            Task assigned is required to create a diary draft.
          </p>

        </form>

      </Modal>

    </div>
  );
}
