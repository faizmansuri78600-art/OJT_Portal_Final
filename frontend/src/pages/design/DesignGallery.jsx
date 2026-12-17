import { useState } from "react";
import { Briefcase, Users, Clock, Award, Bell, FileText, Plus } from "lucide-react";
import {
  Button, Card, StatCard, PageHeader, StatusBadge, Input, Select, Textarea, Checkbox, DataTable, FilterBar, SearchInput,
  Modal, ConfirmDialog, Tabs, ProgressBar, ProgressRing, ProgressPanel, Timeline, Avatar, EmptyState, ErrorState, Loader, useToast, PlainTextView,
  SectionCard, AlertBanner, DashboardHero,
} from "../../components/common";
import useTheme from "../../hooks/useTheme.js";
import { STATUS_TONE } from "../../constants/statusColors.js";

// DEV ONLY (/design). Living reference: every shared component in the current theme. Compare your page against it.
const rows = [
  { _id: "1", name: "Zoya Ansari", company: "TechNova Pvt Ltd", status: "Selected" },
  { _id: "2", name: "Ravi Patil", company: "TechNova Pvt Ltd", status: "Rejected" },
  { _id: "3", name: "Kabir Joshi", company: "DataSense AI", status: "Ongoing" },
];

export default function DesignGallery() {
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [q, setQ] = useState("");
  const cols = [
    { key: "name", header: "Student" }, { key: "company", header: "Company" },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="container-page py-8">
      <PageHeader title="Design gallery" subtitle={`Theme: ${isDark ? "dark" : "light"}. Dev only.`} actions={<Button onClick={toggleTheme}>Toggle theme</Button>} />
      <DashboardHero title="Role Dashboard" greeting="Welcome back, Name" subtitle="DashboardHero: first block of every role's dashboard page." />
      <AlertBanner tone="warning" title="Verification pending" action={{ label: "Complete your profile", to: "/design" }} className="mb-5">AlertBanner: warning | info | danger | success.</AlertBanner>
      <div className="mb-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="blue" label="Applications" value="24" icon={FileText} to="/design" />
        <StatCard tone="purple" label="Offers waiting" value="2" icon={Briefcase} to="/design" />
        <StatCard tone="green" label="Approved hours" value="96 / 120" icon={Clock} to="/design" />
        <StatCard tone="pink" label="Notifications" icon={Bell} to="/design" hint="No value = em dash" />
      </div>
      <div className="mb-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Students" value="120" icon={Users} hint="No link: no arrow" />
        <StatCard tone="green" label="Certificates" value="8" icon={Award} />
      </div>
      <ProgressPanel className="mb-5" title="OJT Progress" value={96} max={120} headline="Approved training hours" caption="of 120 required hours" />
      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <SectionCard icon={Briefcase} title="SectionCard (empty)"><EmptyState icon={Briefcase} title="No placement yet" text="Once you are assigned to an OJT, the details will appear here." /></SectionCard>
        <SectionCard icon={FileText} title="SectionCard (no data ring)"><div className="flex items-center gap-4"><ProgressRing value={null} /><p className="m-0 text-sm text-muted">ProgressRing with value=null shows a grey ring and an em dash.</p></div></SectionCard>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Buttons">
          <div className="flex flex-wrap gap-3">
            <Button icon={Plus}>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="danger">Danger</Button>
            <Button variant="ghost">Ghost</Button><Button loading>Loading</Button><Button disabled>Disabled</Button><Button size="sm">Small</Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 rounded-md bg-navy-800 p-4">
            <Button variant="primary-dark">Login</Button><Button variant="accent">Get Started</Button><Button variant="outline">Outline</Button>
          </div>
        </Card>
        <Card title="Status badges">
          <div className="flex flex-wrap gap-2">{Object.keys(STATUS_TONE).map((s) => <StatusBadge key={s} status={s} />)}</div>
        </Card>
        <Card title="Form">
          <Input label="Full name" placeholder="Zoya Ansari" required />
          <Input label="Email" error="Enter a valid email" defaultValue="zoya@" />
          <Select label="Department" placeholder="Choose..." options={["BCA", "BCS", "MCA"]} />
          <Textarea label="Cover note" hint="Max 500 characters" />
          <Checkbox label="I agree to the OJT rules" />
        </Card>
        <Card title="Progress, tabs, timeline">
          <Tabs tabs={[{ key: "all", label: "All" }, { key: "pending", label: "Pending" }, { key: "done", label: "Done" }]} active={tab} onChange={setTab} />
          <ProgressBar value={96} max={120} label="Approved hours" />
          <div className="my-4 flex items-center gap-4"><ProgressRing value={96} max={120} caption="hours" /><Avatar name="Zoya Ansari" size={48} /></div>
          <Timeline items={[{ title: "Applied", date: "15 Sep 2026", done: true }, { title: "Selected", date: "18 Sep 2026", done: true }, { title: "Offer accepted" }]} />
        </Card>
      </div>
      <Card title="Table" className="mt-5" actions={<Button size="sm" onClick={() => setOpen(true)}>Open modal</Button>}>
        <FilterBar><SearchInput value={q} onChange={setQ} placeholder="Search student" /><Select aria-label="Status" placeholder="All statuses" options={["Selected", "Rejected", "Ongoing"]} /></FilterBar>
        <DataTable columns={cols} rows={rows} page={1} limit={10} total={3} onPageChange={() => {}} />
      </Card>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        <Card title="Loading"><Loader /></Card>
        <Card title="Empty"><EmptyState title="No applications yet" text="Apply to an opportunity to see it here." /></Card>
        <Card title="Error"><ErrorState message="Cannot reach the server." onRetry={() => {}} /></Card>
      </div>
      <Card title="Toasts, dialogs, plain text" className="mt-5">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => toast.success("Saved successfully")}>Success toast</Button>
          <Button variant="secondary" onClick={() => toast.error("Something failed")}>Error toast</Button>
          <Button variant="danger" onClick={() => setConfirm(true)}>Confirm with reason</Button>
        </div>
        <PlainTextView className="mt-4" text={"First paragraph of plain text.\n\nSecond paragraph. <b>Tags are shown as text.</b>"} />
      </Card>
      <Modal open={open} title="Example modal" onClose={() => setOpen(false)} footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => setOpen(false)}>Save</Button></>}>
        <Input label="Title" />
      </Modal>
      <ConfirmDialog open={confirm} title="Reject student" message="This cannot be undone." needReason danger confirmLabel="Reject" onClose={() => setConfirm(false)} onConfirm={async () => setConfirm(false)} />
    </div>
  );
}
