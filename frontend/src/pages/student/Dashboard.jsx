import { Link } from "react-router-dom";
import {
  Bell,
  Briefcase,
  Clock,
  FileText,
  Megaphone,
  UserCheck,
} from "lucide-react";
import {
  Card,
  DataState,
  ProgressBar,
  ProgressRing,
  StatCard as BaseStatCard,
  StatusBadge,
} from "../../components/common";
import useAuth from "../../hooks/useAuth.js";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import * as announcementService from "../../services/announcementService.js";
import * as notificationService from "../../services/notificationService.js";
import * as studentService from "../../services/studentService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

function DashboardHero({ title, greeting, subtitle }) {
  return (
    <header className="card bg-portal-card text-white">
      <p className="m-0 text-sm font-semibold">{title}</p>
      <h1 className="mb-1 mt-2 text-2xl font-extrabold">{greeting}</h1>
      <p className="m-0 text-sm">{subtitle}</p>
    </header>
  );
}

function AlertBanner({ title, action, className = "", children }) {
  return (
    <div
      className={`rounded-md border border-line bg-surface p-4 text-body ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="m-0 font-bold text-heading">{title}</p>
          {children && <p className="mb-0 mt-1 text-sm">{children}</p>}
        </div>

        {action && (
          <Link
            className="text-sm font-semibold text-link underline"
            to={action.to}
          >
            {action.label}
          </Link>
        )}
      </div>
    </div>
  );
}

function SectionCard({ icon: Icon, title, actions, children }) {
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          {Icon && <Icon size={18} aria-hidden="true" />}
          {title}
        </span>
      }
      actions={actions}
      className="mb-5"
    >
      {children}
    </Card>
  );
}

function ProgressPanel({
  title,
  value,
  max,
  headline,
  caption,
  className = "",
}) {
  return (
    <Card className={className}>
      <div className="flex flex-wrap items-center gap-5">
        <ProgressRing value={value} max={max} size={112} />

        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-xl font-bold text-heading">{title}</h2>
          <p className="mb-2 mt-1 font-semibold text-body">{headline}</p>
          <ProgressBar value={value} max={max} showText={false} />
          <p className="mb-0 mt-2 text-sm text-muted">{caption}</p>
        </div>
      </div>
    </Card>
  );
}

function DashboardStatCard({ icon, label, value, to }) {
  return (
    <Link className="block no-underline" to={to}>
      <BaseStatCard
        icon={icon}
        label={label}
        value={value}
        className="border-l-4 border-primary"
      />
    </Link>
  );
}

function MetricState({ request, children }) {
  return (
    <DataState
      loading={request.loading}
      error={request.error}
      onRetry={request.reload}
    >
      {children}
    </DataState>
  );
}

export default function Dashboard() {
  const { user } = useAuth();

  const profile = useFetch(() => studentService.getMyProfile());
  const applications = useFetch(() =>
    studentService.getMyApplications({ page: 1, limit: 5 })
  );
  const offers = useFetch(() =>
    studentService.getMyApplications({
      status: "Selected",
      page: 1,
      limit: 50,
    })
  );
  const ojt = useFetch(() => studentService.getMyOjt());
  const notifications = useFetch(() =>
    notificationService.listNotifications({ page: 1, limit: 50 })
  );
  const announcements = useFetch(() =>
    announcementService.listAnnouncements()
  );

  const studentProfile = profile.data;
  const currentOjt = ojt.data?.current;
  const hours = currentOjt?.hours;
  const latestApplications = asItems(applications.data);
  const latestAnnouncements = asItems(announcements.data).slice(0, 3);

  const applicationCount =
    applications.data && Number.isFinite(applications.data.total)
      ? applications.data.total
      : undefined;

  const offersWaiting = offers.data
    ? asItems(offers.data).filter((application) => application.canRespond)
        .length
    : undefined;

  const approvedHours =
    hours &&
    Number.isFinite(hours.approved) &&
    Number.isFinite(hours.required)
      ? `${hours.approved} / ${hours.required}`
      : undefined;

  const unreadNotifications =
    notifications.data &&
    Number.isFinite(notifications.data.unreadCount)
      ? notifications.data.unreadCount
      : undefined;

  return (
    <div>
      <DashboardHero
        title="Student Dashboard"
        greeting={user?.name ? `Welcome back, ${user.name}` : "Welcome back"}
        subtitle="Track your OJT journey and progress."
      />

      <div className="my-5">
        <DataState
          loading={profile.loading}
          error={profile.error}
          onRetry={profile.reload}
          empty={!studentProfile}
          emptyTitle="Profile unavailable"
          emptyText="Your profile information could not be loaded."
        >
          {studentProfile?.verificationStatus === "Pending" && (
            <AlertBanner
              tone="warning"
              title="Verification pending"
              action={{
                label: "Complete your profile",
                to: PATHS.STUDENT.PROFILE,
              }}
              className="mb-3"
            >
              Your profile is under review.
            </AlertBanner>
          )}

          {studentProfile?.verificationStatus === "Rejected" && (
            <AlertBanner
              tone="danger"
              title="Verification rejected"
              action={{
                label: "Update your profile",
                to: PATHS.STUDENT.PROFILE,
              }}
              className="mb-3"
            >
              {studentProfile.rejectReason ||
                "Please update your profile and submit it again."}
            </AlertBanner>
          )}

          {studentProfile?.missingProfileFields?.includes("resumeUrl") && (
            <AlertBanner
              tone="info"
              title="Resume missing"
              action={{
                label: "Upload resume",
                to: PATHS.STUDENT.PROFILE,
              }}
            >
              Upload your resume to apply for OJT.
            </AlertBanner>
          )}
        </DataState>
      </div>

      <div className="mb-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricState request={applications}>
          <DashboardStatCard
            tone="blue"
            icon={FileText}
            label="Applications"
            value={applicationCount}
            to={PATHS.STUDENT.MY_APPLICATIONS}
          />
        </MetricState>

        <MetricState request={offers}>
          <DashboardStatCard
            tone="purple"
            icon={Briefcase}
            label="Offers waiting"
            value={offersWaiting}
            to={PATHS.STUDENT.MY_APPLICATIONS}
          />
        </MetricState>

        <MetricState request={ojt}>
          <DashboardStatCard
            tone="green"
            icon={Clock}
            label="Approved hours"
            value={approvedHours}
            to={PATHS.STUDENT.MY_OJT}
          />
        </MetricState>

        <MetricState request={notifications}>
          <DashboardStatCard
            tone="pink"
            icon={Bell}
            label="Notifications"
            value={unreadNotifications}
            to={PATHS.STUDENT.NOTIFICATIONS}
          />
        </MetricState>
      </div>

      <DataState
        loading={ojt.loading}
        error={ojt.error}
        onRetry={ojt.reload}
        empty={!hours}
        emptyIcon={Clock}
        emptyTitle="OJT progress will appear here"
        emptyText={
          ojt.data?.awaitingAssignment?.message ||
          "Your approved training hours will appear after a placement is assigned."
        }
      >
        {hours && (
          <ProgressPanel
            className="mb-5"
            title="OJT Progress"
            value={hours.approved}
            max={hours.required}
            headline="Approved training hours"
            caption={`${hours.approved} approved · ${hours.pending} pending · ${hours.remaining} remaining · ${hours.percent}% complete`}
          />
        )}
      </DataState>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <SectionCard
          icon={Briefcase}
          title="Current OJT"
          actions={
            <Link
              to={PATHS.STUDENT.MY_OJT}
              className="text-sm font-semibold text-link"
            >
              View details
            </Link>
          }
        >
          <DataState
            loading={ojt.loading}
            error={ojt.error}
            onRetry={ojt.reload}
            empty={!currentOjt}
            emptyIcon={Briefcase}
            emptyTitle="No placement yet"
            emptyText={
              ojt.data?.awaitingAssignment?.message ||
              "Once you are assigned to an OJT, the details will appear here."
            }
          >
            {currentOjt && (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="m-0 text-base font-bold text-heading">
                    {currentOjt.opportunity?.title}
                  </p>
                  <p className="m-0 text-sm text-body">
                    {currentOjt.company?.name}
                  </p>

                  {currentOjt.mentor?.name && (
                    <p className="m-0 mt-1 flex items-center gap-1.5 text-sm text-muted">
                      <UserCheck size={16} aria-hidden="true" />
                      Mentor: {currentOjt.mentor.name}
                    </p>
                  )}
                </div>

                <StatusBadge status={currentOjt.status} />
              </div>
            )}
          </DataState>
        </SectionCard>

        <SectionCard
          icon={FileText}
          title="Latest Applications"
          actions={
            <Link
              to={PATHS.STUDENT.MY_APPLICATIONS}
              className="text-sm font-semibold text-link"
            >
              View all
            </Link>
          }
        >
          <DataState
            loading={applications.loading}
            error={applications.error}
            onRetry={applications.reload}
            empty={latestApplications.length === 0}
            emptyIcon={FileText}
            emptyTitle="Your applications will appear here"
            emptyText="Applications you submit will be listed here."
          >
            <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
              {latestApplications.map((application) => (
                <li
                  key={idOf(application)}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-bold text-heading">
                      {application.opportunity?.title}
                    </p>
                    <p className="m-0 truncate text-caption text-muted">
                      {application.company?.name} ·{" "}
                      {formatDateOnly(application.appliedOn)}
                    </p>
                  </div>

                  <StatusBadge status={application.status} />
                </li>
              ))}
            </ul>
          </DataState>
        </SectionCard>
      </div>

      <SectionCard icon={Megaphone} title="Latest Announcements">
        <DataState
          loading={announcements.loading}
          error={announcements.error}
          onRetry={announcements.reload}
          empty={latestAnnouncements.length === 0}
          emptyIcon={Megaphone}
          emptyTitle="No announcements available"
          emptyText="Check back later for important updates and information."
        >
          <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
            {latestAnnouncements.map((announcement) => (
              <li
                key={idOf(announcement)}
                className="py-2.5 first:pt-0 last:pb-0"
              >
                <p className="m-0 text-sm font-bold text-heading">
                  {announcement.title}
                </p>
                <p className="m-0 line-clamp-2 text-sm text-body">
                  {announcement.message}
                </p>
                <p className="m-0 text-caption text-muted">
                  {formatDateOnly(announcement.publishedOn)}
                </p>
              </li>
            ))}
          </ul>
        </DataState>
      </SectionCard>
    </div>
  );
}