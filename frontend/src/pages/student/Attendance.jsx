
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Pencil,
  Save,
  Target,
  Timer,
} from "lucide-react";

import {
  Button,
  Card,
  DataState,
  DataTable,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  StatusBadge,
  Textarea,
  useToast,
} from "../../components/common/index.js";

import useFetch from "../../hooks/useFetch.js";

import {
  getMyAttendance,
  markAttendance,
  updateAttendance,
} from "../../services/studentActivityService.js";

import { getErrorMessage } from "../../services/api.js";
import { idOf } from "../../utils/data.js";
import {
  formatDateOnly,
  todayIST,
} from "../../utils/formatDate.js";

const PAGE_SIZE = 31;

const EMPTY_FORM = {
  status: "Present",
  hoursLogged: "8",
  taskNote: "",
};

function getMaxHours(status, availableHours) {
  const dailyLimit = status === "Half Day" ? 4 : 8;
  return Math.max(0, Math.min(dailyLimit, availableHours));
}

function AttendanceFormFields({
  form,
  setForm,
  errors,
  disabled,
  maxHours,
  availableHours,
  prefix,
}) {
  const isAbsent = form.status === "Absent";

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleStatusChange = (event) => {
    const status = event.target.value;
    const nextMaxHours = getMaxHours(status, availableHours);

    setForm((current) => ({
      ...current,
      status,
      hoursLogged:
        status === "Absent" ? "0" : String(nextMaxHours),
    }));
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Attendance Status"
          required
          value={form.status}
          onChange={handleStatusChange}
          disabled={disabled}
          options={[
            { value: "Present", label: "Present" },
            { value: "Half Day", label: "Half Day" },
            { value: "Absent", label: "Absent" },
          ]}
        />

        <Input
          id={`${prefix}-hours`}
          label="Hours"
          type="number"
          min={isAbsent ? 0 : 0.5}
          max={isAbsent ? 0 : maxHours}
          step={0.5}
          required
          value={form.hoursLogged}
          disabled={disabled || isAbsent}
          error={errors.hoursLogged}
          hint={
            isAbsent
              ? "Absent attendance must be recorded as 0 hours."
              : `Enter 0.5 to ${maxHours} hours in 0.5-hour increments.`
          }
          onChange={(event) =>
            updateField("hoursLogged", event.target.value)
          }
        />
      </div>

      <Textarea
        id={`${prefix}-task-note`}
        label="Task Note"
        required={!isAbsent}
        rows={3}
        maxLength={300}
        value={form.taskNote}
        disabled={disabled}
        error={errors.taskNote}
        placeholder="Briefly describe the work you did today..."
        hint={`${form.taskNote.length}/300 characters`}
        onChange={(event) =>
          updateField("taskNote", event.target.value)
        }
      />
    </div>
  );
}

export default function Attendance() {
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [editingEntry, setEditingEntry] = useState(null);
  const [todayRecord, setTodayRecord] = useState(null);

  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [editErrors, setEditErrors] = useState({});
  const [editSaving, setEditSaving] = useState(false);

  const pageChanged = useRef(false);

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() =>
    getMyAttendance({
      page,
      limit: PAGE_SIZE,
    })
  );

  useEffect(() => {
    if (pageChanged.current) {
      reload();
    } else {
      pageChanged.current = true;
    }
  }, [page, reload]);

  const placement = data?.placement ?? null;
  const summary = data?.summary ?? null;

  const rows = Array.isArray(data?.items)
    ? data.items
    : [];

  const pagination = data?.pagination;
  const today = todayIST();

  const currentPageTodayEntry = useMemo(
    () =>
      rows.find((row) => row.date === today) ?? null,
    [rows, today]
  );

  useEffect(() => {
    if (page === 1) {
      setTodayRecord(currentPageTodayEntry);
    }
  }, [page, currentPageTodayEntry]);

  const todayEntry =
    page === 1 ? currentPageTodayEntry : todayRecord;

  const approvedHours = Number(
    summary?.approvedHours ?? 0
  );

  const pendingHours = Number(
    summary?.pendingHours ?? 0
  );

  const requiredHours = Number(
    summary?.requiredHours ??
      placement?.requiredHours ??
      0
  );

  const remainingHours = Number(
    summary?.remainingHours ??
      Math.max(
        0,
        requiredHours - approvedHours - pendingHours
      )
  );

  const loggedHours = approvedHours + pendingHours;

  const hoursComplete =
    requiredHours > 0 && remainingHours <= 0;

  const isOngoing =
    placement?.status === "Ongoing";

  const canMarkToday = Boolean(
    placement &&
      isOngoing &&
      !hoursComplete &&
      !todayEntry
  );

  const validateForm = (values, maxHours) => {
    const errors = {};
    const hours = Number(values.hoursLogged);

    if (!Number.isFinite(hours)) {
      errors.hoursLogged = "Enter valid attendance hours.";
    } else if (values.status === "Absent") {
      if (hours !== 0) {
        errors.hoursLogged =
          "Absent attendance must be 0 hours.";
      }
    } else if (
      hours < 0.5 ||
      hours > maxHours ||
      (hours * 2) % 1 !== 0
    ) {
      errors.hoursLogged =
        `Enter between 0.5 and ${maxHours} hours in 0.5-hour increments.`;
    }

    if (
      values.status !== "Absent" &&
      !values.taskNote.trim()
    ) {
      errors.taskNote = "Task note is required.";
    }

    if (values.taskNote.length > 300) {
      errors.taskNote =
        "Task note cannot exceed 300 characters.";
    }

    return errors;
  };

  const handleMarkAttendance = async (event) => {
    event.preventDefault();

    const maxHours = getMaxHours(
      form.status,
      remainingHours
    );

    const errors = validateForm(form, maxHours);

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);

    try {
      // Backend generates today's date in IST.
      // Do not send a date field.
      await markAttendance({
        status: form.status,
        hoursLogged: Number(form.hoursLogged),
        taskNote: form.taskNote.trim(),
      });

      toast.success(
        "Attendance submitted successfully."
      );

      setForm(EMPTY_FORM);
      setFieldErrors({});

      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (row) => {
    if (!row.canEdit) return;

    setEditingEntry(row);

    setEditForm({
      status: row.status,
      hoursLogged: String(row.hoursLogged ?? 0),
      taskNote: row.taskNote ?? "",
    });

    setEditErrors({});
  };

  const closeEdit = () => {
    if (editSaving) return;

    setEditingEntry(null);
    setEditForm(EMPTY_FORM);
    setEditErrors({});
  };

  const handleUpdateAttendance = async () => {
    if (!editingEntry) return;

    const excludedPendingHours =
      editingEntry.approvalStatus === "Pending"
        ? Number(editingEntry.hoursLogged || 0)
        : 0;

    const availableHours =
      remainingHours + excludedPendingHours;

    const maxHours = getMaxHours(
      editForm.status,
      availableHours
    );

    const errors = validateForm(
      editForm,
      maxHours
    );

    setEditErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setEditSaving(true);

    try {
      await updateAttendance(
        idOf(editingEntry),
        {
          status: editForm.status,
          hoursLogged: Number(editForm.hoursLogged),
          taskNote: editForm.taskNote.trim(),
        }
      );

      toast.success(
        "Attendance updated and sent for approval."
      );

      setEditingEntry(null);
      setEditForm(EMPTY_FORM);
      setEditErrors({});

      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setEditSaving(false);
    }
  };

  const columns = [
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <span className="whitespace-nowrap font-medium text-heading">
          {formatDateOnly(row.date)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <StatusBadge status={row.status} />
      ),
    },
    {
      key: "hoursLogged",
      header: "Hours",
      render: (row) => (
        <span className="whitespace-nowrap font-semibold text-heading">
          {Number(row.hoursLogged ?? 0).toFixed(1)} h
        </span>
      ),
    },
    {
      key: "taskNote",
      header: "Task Note",
      render: (row) => (
        <span className="block min-w-40 max-w-xs text-sm text-body">
          {row.taskNote || "—"}
        </span>
      ),
    },
    {
      key: "approvalStatus",
      header: "Approval Status",
      render: (row) => (
        <div className="min-w-28">
          <StatusBadge status={row.approvalStatus} />

          {row.approvalStatus === "Rejected" &&
            row.rejectReason && (
              <p className="mb-0 mt-1 max-w-xs text-xs text-danger-text">
                Company reason: {row.rejectReason}
              </p>
            )}
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      render: (row) =>
        row.canEdit ? (
          <Button
            size="sm"
            variant="secondary"
            icon={Pencil}
            onClick={() => openEdit(row)}
          >
            Edit &amp; Resubmit
          </Button>
        ) : (
          <span className="text-sm text-muted">
            —
          </span>
        ),
    },
  ];

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Attendance"
        subtitle="Record your daily OJT attendance and track your completed hours."
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!data}
        emptyIcon={CalendarDays}
        emptyTitle="Attendance information unavailable"
        emptyText="Attendance information could not be loaded. Please retry."
      >
        {!placement ? (
          <Card>
            <EmptyState
              icon={CalendarDays}
              title="No OJT placement found"
              text="Your attendance will be available after an OJT placement is assigned to you."
            />
          </Card>
        ) : (
          <>
            {/* Today's date and OJT status */}
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
              <CalendarDays
                size={17}
                aria-hidden="true"
              />

              <span>
                Today (IST): {formatDateOnly(today)}
              </span>

              <span className="mx-1">•</span>

              <span>OJT status:</span>

              <StatusBadge status={placement.status} />
            </div>

            {/* Attendance progress */}
            <Card title="OJT Attendance Progress">
              <div className="mb-5 grid gap-3 sm:grid-cols-3">
                <StatCard
                  label="Approved Hours"
                  value={`${approvedHours.toFixed(1)} h`}
                  icon={CheckCircle2}
                  tone="green"
                />

                <StatCard
                  label="Pending Hours"
                  value={`${pendingHours.toFixed(1)} h`}
                  icon={Timer}
                  tone="pink"
                />

                <StatCard
                  label="Required Hours"
                  value={`${requiredHours.toFixed(1)} h`}
                  icon={Target}
                  tone="blue"
                />
              </div>

              <ProgressBar
                value={loggedHours}
                max={requiredHours || 1}
                label="Approved + pending hours"
              />

              <div className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-2 text-sm text-muted">
                <span>
                  Approved: {approvedHours.toFixed(1)} h
                </span>

                <span>
                  Pending: {pendingHours.toFixed(1)} h
                </span>

                <span>
                  Remaining: {remainingHours.toFixed(1)} h
                </span>
              </div>
            </Card>

            {/* Today's attendance form */}
            <Card title="Mark Today's Attendance">
              {!isOngoing && (
                <div className="mb-4 rounded-md border border-line bg-surface-alt p-3 text-sm text-body">
                  Attendance can be submitted only while your OJT status is Ongoing. Your current status is {placement.status}.
                </div>
              )}

              {hoursComplete && (
                <div className="mb-4 rounded-md border border-line bg-surface-alt p-3 text-sm text-body">
                  Your required OJT hours are complete. Additional attendance cannot be submitted.
                </div>
              )}

              {todayEntry && (
                <div className="mb-4 rounded-md border border-line bg-surface-alt p-3 text-sm text-body">
                  Today's attendance has already been recorded with status{" "}
                  <strong>
                    {todayEntry.approvalStatus}
                  </strong>.

                  {todayEntry.canEdit
                    ? " You can edit it from the Attendance History below."
                    : " A second attendance entry cannot be submitted for the same day."}
                </div>
              )}

              <form
                onSubmit={handleMarkAttendance}
                noValidate
              >
                <AttendanceFormFields
                  prefix="attendance-today"
                  form={form}
                  setForm={setForm}
                  errors={fieldErrors}
                  disabled={!canMarkToday || saving}
                  maxHours={getMaxHours(
                    form.status,
                    remainingHours
                  )}
                  availableHours={remainingHours}
                />

                <div className="mt-2 flex justify-end">
                  <Button
                    type="submit"
                    icon={Save}
                    loading={saving}
                    disabled={!canMarkToday || saving}
                  >
                    Save Attendance
                  </Button>
                </div>
              </form>
            </Card>

            {/* Attendance history */}
            <Card title="Attendance History">
              <DataTable
                columns={columns}
                rows={rows}
                emptyTitle="No attendance records found"
                emptyText="Your submitted attendance records will appear here."
                page={pagination?.page ?? page}
                limit={pagination?.limit ?? PAGE_SIZE}
                total={pagination?.total ?? rows.length}
                onPageChange={setPage}
              />
            </Card>
          </>
        )}
      </DataState>

      {/* Edit attendance modal */}
      <Modal
        open={Boolean(editingEntry)}
        title="Edit and resubmit attendance"
        onClose={closeEdit}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeEdit}
              disabled={editSaving}
            >
              Cancel
            </Button>

            <Button
              icon={Save}
              loading={editSaving}
              disabled={editSaving}
              onClick={handleUpdateAttendance}
            >
              Update Attendance
            </Button>
          </>
        }
      >
        {editingEntry && (
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted">
              <Clock3
                size={16}
                aria-hidden="true"
              />

              <span>
                Attendance date:{" "}
                {formatDateOnly(editingEntry.date)}
              </span>

              <StatusBadge
                status={editingEntry.approvalStatus}
              />
            </div>

            {editingEntry.rejectReason && (
              <div className="mb-4 rounded-md border border-line bg-surface-alt p-3">
                <p className="mb-1 text-sm font-semibold text-heading">
                  Company feedback
                </p>

                <p className="m-0 text-sm text-body">
                  {editingEntry.rejectReason}
                </p>
              </div>
            )}

            <AttendanceFormFields
              prefix="attendance-edit"
              form={editForm}
              setForm={setEditForm}
              errors={editErrors}
              disabled={editSaving}
              maxHours={getMaxHours(
                editForm.status,
                remainingHours +
                  (editingEntry.approvalStatus === "Pending"
                    ? Number(editingEntry.hoursLogged || 0)
                    : 0)
              )}
              availableHours={
                remainingHours +
                (editingEntry.approvalStatus === "Pending"
                  ? Number(editingEntry.hoursLogged || 0)
                  : 0)
              }
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
