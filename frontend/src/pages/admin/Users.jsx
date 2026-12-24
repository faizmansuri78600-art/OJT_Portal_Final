import { useEffect, useState } from "react";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { Button, Card, ConfirmDialog, DataTable, FilterBar, SearchInput, Input, Select, Modal, PageHeader, StatusBadge, useToast } from "../../components/common";
import { listUsers, createUser, updateUser, resetUserPassword } from "../../services/adminService.js";

const ROLES = ["Student", "CompanyCoordinator", "Faculty", "CollegeCoordinator", "Administrator"];
const EMPTY = { role: "Faculty", name: "", email: "", department: "", designation: "" };

export default function Users() {
  const toast = useToast();
  const [filter, setFilter] = useState({ q: "", role: "", status: "", page: 1 });
  const [form, setForm] = useState(null);
  const [action, setAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const { data, loading, error, reload } = useFetch(
    () => listUsers({ ...Object.fromEntries(Object.entries(filter).filter(([, v]) => v)), limit: 10 }), [filter]);
  const set = (patch) => setFilter((f) => ({ ...f, page: 1, ...patch }));
  const field = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  const run = async (fn, message) => {
    setSaving(true);
    try { await fn(); toast.success(message); setForm(null); reload(); }
    catch (err) { toast.error(getErrorMessage(err)); }
    finally { setSaving(false); setAction(null); }
  };
  const create = () => run(() => createUser(Object.fromEntries(Object.entries(form).filter(([, v]) => v.trim()))), "User created. Password sent by email.");

  return (<>
    <PageHeader title="Manage Users" actions={<Button onClick={() => setForm(EMPTY)}>Create user</Button>} />
    <Card>
      <FilterBar>
        <SearchInput value={filter.q} onChange={(q) => set({ q })} placeholder="Search by email" />
        <Select aria-label="Role" placeholder="All roles" options={ROLES} value={filter.role} onChange={(e) => set({ role: e.target.value })} />
        <Select aria-label="Status" placeholder="All statuses" options={["PendingEmail", "Active", "Suspended"]} value={filter.status} onChange={(e) => set({ status: e.target.value })} />
      </FilterBar>
      <DataTable rows={data?.items || []} rowKey="id" loading={loading} error={error} onRetry={reload}
        page={data?.page} limit={data?.limit} total={data?.total} onPageChange={(page) => set({ page })}
        columns={[{ key: "name", header: "Name" }, { key: "email", header: "Email" }, { key: "role", header: "Role" },
          { key: "status", header: "Status", render: (u) => <StatusBadge status={u.status} /> },
          { key: "actions", header: "Actions", render: (u) => <div className="flex flex-wrap gap-2">
            {(u.status === "Suspended" ? ["reactivate"] : ["suspend", "delete"]).concat("reset password").map((type) =>
              <Button key={type} size="sm" variant="secondary" onClick={() => setAction({ type, user: u })}>{type}</Button>)}
          </div> }]} />
    </Card>
    {form && <Modal open title="Create user" onClose={() => setForm(null)} footer={<Button loading={saving} onClick={create}>Create</Button>}>
      <Select label="Role" options={ROLES.slice(2)} {...field("role")} />
      <Input label="Name" required {...field("name")} /><Input label="Email" type="email" required {...field("email")} />
      <Input label="Department" {...field("department")} /><Input label="Designation" {...field("designation")} />
    </Modal>}
    {action && <ConfirmDialog open title={`Confirm: ${action.type}`} message={action.user.email} onClose={() => setAction(null)}
      onConfirm={() => run(() => action.type === "reset password" ? resetUserPassword(action.user.id) : updateUser(action.user.id, { action: action.type }), "Done")} />}
  </>);
}
