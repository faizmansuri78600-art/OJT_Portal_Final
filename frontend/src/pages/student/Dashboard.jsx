import { Link } from "react-router-dom";
import { Bell, Briefcase, Clock, FileText, Megaphone, UserCheck } from "lucide-react";
import {
  AlertBanner, DashboardHero, DataState, ProgressPanel, SectionCard, StatCard, StatusBadge,
} from "../../components/common";
import useAuth from "../../hooks/useAuth.js";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import * as studentService from "../../services/studentService.js";
import * as notificationService from "../../services/notificationService.js";
import * as announcementService from "../../services/announcementService.js";
import { asItems, idOf, totalOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Safwan | Route: /student/dashboard
// Reference: design-system/reference/student-dashboard-reference.png (design v2.1). Layout and data contract: docs/frontend/members/safwan.md.
// Six independent useFetch calls: one failing block never blanks the page.
export default function Dashboard() {
  const { user } = useAuth();
  const profile = useFetch(() => studentService.getMyProfile());
  const apps = useFetch(() => studentService.getMyApplications({ page: 1, limit: 5 }));
  const offers = useFetch(() => studentService.getMyApplications({ status: "Selected", page: 1, limit: 50 }));
  const ojt = useFetch(() => studentService.getMyOjt());
  const notes = useFetch(() => notificationService.listNotifications({ page: 1, limit: 50 }));
  const news = useFetch(() => announcementService.listAnnouncements());

  const p = profile.data;
  const current = ojt.data?.current;
  const hours = current?.hours;
  const latest = asItems(apps.data);
  const announcements = asItems(news.data).slice(0, 3);

  return (
    <div>
      <DashboardHero
        title="Student Dashboard"
        greeting={user?.name ? `Welcome back, ${user.name}` : "Welcome back"}
        subtitle="Track your OJT journey and progress."
      />

      {p?.verificationStatus === "Pending" && (
        <AlertBanner tone="warning" title="Verification pending" action={{ label: "Complete your profile", to: PATHS.STUDENT.PROFILE }} className="mb-5">
          Your profile is under review.
        </AlertBanner>
      )}
      {p?.verificationStatus === "Rejected" && (
        <AlertBanner tone="danger" title="Verification rejected" action={{ label: "Update your profile", to: PATHS.STUDENT.PROFILE }} className="mb-5">
          {p.rejectReason || "Please update your profile and submit it again."}
        </AlertBanner>
      )}
      {p?.missingProfileFields?.includes("resumeUrl") && (
        <AlertBanner tone="info" title="Resume missing" action={{ label: "Upload resume", to: PATHS.STUDENT.PROFILE }} className="mb-5">
          Upload your resume to apply for OJT.
        </AlertBanner>
      )}

      <div className="mb-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="blue" icon={FileText} label="Applications" value={apps.data ? totalOf(apps.data) : undefined} to={PATHS.STUDENT.MY_APPLICATIONS} />
        <StatCard tone="purple" icon={Briefcase} label="Offers waiting" value={offers.data ? asItems(offers.data).filter((a) => a.canRespond === true).length : undefined} to={PATHS.STUDENT.MY_APPLICATIONS} />
        <StatCard tone="green" icon={Clock} label="Approved hours" value={hours ? `${hours.approved} / ${hours.required}` : undefined} to={PATHS.STUDENT.MY_OJT} />
        <StatCard tone="pink" icon={Bell} label="Notifications" value={notes.data ? asItems(notes.data).filter((n) => !n.isRead).length : undefined} to={PATHS.STUDENT.NOTIFICATIONS} />
      </div>

      <ProgressPanel
        className="mb-5"
        title="OJT Progress"
        value={hours ? hours.approved : null}
        max={hours?.required}
        headline="Approved training hours"
        caption={hours ? `of ${hours.required} required hours` : "Your progress will appear once you are placed."}
      />

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <SectionCard icon={Briefcase} title="Current OJT" actions={<Link to={PATHS.STUDENT.MY_OJT} className="text-sm font-semibold">View details</Link>}>
          <DataState loading={ojt.loading} error={ojt.error} onRetry={ojt.reload} empty={!current} emptyIcon={Briefcase} emptyTitle="No placement yet" emptyText={ojt.data?.awaitingAssignment?.message || "Once you are assigned to an OJT, the details will appear here."}>
            {current && (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="m-0 text-base font-bold text-heading">{current.opportunity?.title}</p>
                  <p className="m-0 text-sm text-body">{current.company?.name}</p>
                  {current.mentor?.name && <p className="m-0 mt-1 flex items-center gap-1.5 text-sm text-muted"><UserCheck size={16} aria-hidden="true" /> Mentor: {current.mentor.name}</p>}
                </div>
                <StatusBadge status={current.status} />
              </div>
            )}
          </DataState>
        </SectionCard>

        <SectionCard icon={FileText} title="Latest Applications" actions={<Link to={PATHS.STUDENT.MY_APPLICATIONS} className="text-sm font-semibold">View all</Link>}>
          <DataState loading={apps.loading} error={apps.error} onRetry={apps.reload} empty={!latest.length} emptyIcon={FileText} emptyTitle="Your applications will appear here" emptyText="All your submitted applications will be listed here.">
            <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
              {latest.map((a) => (
                <li key={idOf(a)} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-bold text-heading">{a.opportunity?.title}</p>
                    <p className="m-0 truncate text-caption text-muted">{a.company?.name} &middot; {formatDateOnly(a.appliedOn)}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          </DataState>
        </SectionCard>
      </div>

      <SectionCard icon={Megaphone} title="Latest Announcements">
        <DataState loading={news.loading} error={news.error} onRetry={news.reload} empty={!announcements.length} emptyIcon={Megaphone} emptyTitle="No announcements available" emptyText="Check back later for important updates and information.">
          <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
            {announcements.map((n) => (
              <li key={idOf(n)} className="py-2.5 first:pt-0 last:pb-0">
                <p className="m-0 text-sm font-bold text-heading">{n.title}</p>
                <p className="m-0 line-clamp-2 text-sm text-body">{n.message}</p>
                <p className="m-0 text-caption text-muted">{formatDateOnly(n.publishedOn)}</p>
              </li>
            ))}
          </ul>
        </DataState>
      </SectionCard>
    </div>
  );
}
