import { Link } from "react-router-dom";
import {
  FileText,
  Newspaper,
  CircleHelp,
  Image,
  Handshake,
  Mail,
  Clock,
  ExternalLink,
  Eye,
  UserRound,
  PlusCircle,
  Pencil,
  Upload,
  Trash2,
  FileCheck2,
  ArrowRight,
} from "lucide-react";

import { PATHS } from "../../../routes/paths.js";
import { getWebsiteDashboard } from "../../../services/websiteService.js";
import useFetch from "../../../hooks/useFetch.js";
import DataState from "../../../components/common/DataState.jsx";
import { formatTimestampIST } from "../../../utils/formatDate.js";

// Format audit action for display
function formatAction(action = "") {
  const value = action.split(".").pop() || action;

  return value.charAt(0).toUpperCase() + value.slice(1);
}

// Action badge styling
function getActionClass(action = "") {
  const value = action.toLowerCase();

  if (value.includes("create")) return "action-created";
  if (value.includes("update")) return "action-updated";
  if (value.includes("publish")) return "action-published";
  if (value.includes("draft")) return "action-draft";
  if (value.includes("delete")) return "action-deleted";

  return "action-updated";
}

// Action icon
function ActionIcon({ action = "" }) {
  const value = action.toLowerCase();

  if (value.includes("create")) {
    return <PlusCircle size={14} />;
  }

  if (value.includes("publish")) {
    return <Upload size={14} />;
  }

  if (value.includes("delete")) {
    return <Trash2 size={14} />;
  }

  if (value.includes("draft")) {
    return <FileCheck2 size={14} />;
  }

  return <Pencil size={14} />;
}

export default function WebsiteDashboard() {
  // Fetch dashboard data from existing backend API
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => getWebsiteDashboard());

  // API response data
  const pages = data?.pages || {};
  const news = data?.news || {};
  const faqs = data?.faqs || {};
  const stories = data?.stories || {};
  const partners = data?.partners || {};
  const messages = data?.messages || {};

  // Latest 10 website activity records
  const activity = Array.isArray(data?.recentChanges)
    ? data.recentChanges.slice(0, 10)
    : [];

  // Dashboard statistics
  const stats = [
    {
      title: "Pages",
      published: pages.published,
      draft: pages.draftPending,
      icon: FileText,
      color: "blue",
      link: PATHS.ADMIN.WEBSITE_PAGES,
    },
    {
      title: "News",
      published: news.Published,
      draft: news.Draft,
      icon: Newspaper,
      color: "green",
      link: PATHS.ADMIN.WEBSITE_NEWS,
    },
    {
      title: "FAQs",
      published: faqs.Published,
      draft: faqs.Draft,
      icon: CircleHelp,
      color: "purple",
      link: PATHS.ADMIN.WEBSITE_FAQS,
    },
    {
      title: "Stories",
      published: stories.Published,
      draft: stories.Draft,
      icon: Image,
      color: "orange",
      link: PATHS.ADMIN.WEBSITE_STORIES,
    },
    {
      title: "Partners",
      published: partners.Published,
      draft: partners.Draft,
      icon: Handshake,
      color: "pink",
      link: PATHS.ADMIN.WEBSITE_PARTNERS,
    },
  ];

  // Quick action links
  const quickActions = [
    {
      title: "Manage Pages",
      icon: FileText,
      color: "quick-blue",
      link: PATHS.ADMIN.WEBSITE_PAGES,
    },
    {
      title: "Manage News",
      icon: Newspaper,
      color: "quick-green",
      link: PATHS.ADMIN.WEBSITE_NEWS,
    },
    {
      title: "Manage FAQs",
      icon: CircleHelp,
      color: "quick-purple",
      link: PATHS.ADMIN.WEBSITE_FAQS,
    },
    {
      title: "Manage Stories",
      icon: Image,
      color: "quick-orange",
      link: PATHS.ADMIN.WEBSITE_STORIES,
    },
    {
      title: "Manage Partners",
      icon: Handshake,
      color: "quick-pink",
      link: PATHS.ADMIN.WEBSITE_PARTNERS,
    },
    {
      title: "Messages",
      icon: Mail,
      color: "quick-blue",
      link: PATHS.ADMIN.WEBSITE_MESSAGES,
    },
  ];

  return (
    <div className="website-dashboard">

      {/* PAGE HEADER */}
      <div className="website-dashboard-header">
        <h2>Website Dashboard</h2>
        <p>
          Overview of website content and activity.
        </p>
      </div>

      {/* LOADING / ERROR / DASHBOARD */}
      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
      >
        <>

          {/* WEBSITE STATISTICS */}
          <div className="website-dashboard-stats">

            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  to={item.link}
                  className={`website-stat-card website-stat-${item.color}`}
                  key={item.title}
                >
                  <div className="website-stat-top">
                    <span className="website-stat-icon">
                      <Icon size={23} />
                    </span>

                    <strong>{item.title}</strong>
                  </div>

                  <div className="website-stat-counts">
                    <div>
                      <span>Published</span>
                      <strong>{item.published ?? 0}</strong>
                    </div>

                    <div>
                      <span>Draft</span>
                      <strong>{item.draft ?? 0}</strong>
                    </div>
                  </div>
                </Link>
              );
            })}

            {/* CONTACT MESSAGES */}
            <Link
              to={PATHS.ADMIN.WEBSITE_MESSAGES}
              className="website-stat-card website-stat-blue"
            >
              <div className="website-stat-top">
                <span className="website-stat-icon">
                  <Mail size={23} />
                </span>

                <strong>Contact Messages</strong>
              </div>

              <div className="website-message-count">
                <span>Unread</span>
                <strong>{messages.new ?? 0}</strong>
              </div>
            </Link>

          </div>

          {/* QUICK ACTIONS */}
          <section className="website-quick-panel">

            <h3>Quick Actions</h3>

            <div className="website-quick-actions">

              {quickActions.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.title}
                    to={item.link}
                    className={`website-quick-action ${item.color}`}
                  >
                    <Icon size={17} />

                    <span>{item.title}</span>

                    <ArrowRight size={14} />
                  </Link>
                );
              })}

            </div>

          </section>

          {/* RECENT WEBSITE ACTIVITY */}
          <section className="website-activity-panel">

            <div className="website-activity-heading">

              <div className="website-activity-title">

                <span className="website-activity-clock">
                  <Clock size={25} />
                </span>

                <div>
                  <h3>Recent Website Activity</h3>
                  <p>
                    Latest 10 actions on website content.
                  </p>
                </div>

              </div>

              <Link
                to={PATHS.ADMIN.AUDIT_LOG}
                className="website-view-activity"
              >
                <ExternalLink size={16} />
                View All Activity
              </Link>

            </div>

            {/* ACTIVITY TABLE */}
            <div className="website-activity-scroll">

              <table className="website-activity-table">

                <thead>
                  <tr>
                    <th>#</th>
                    <th>Timestamp (IST)</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Content Type</th>
                    <th>Item</th>
                    <th>View</th>
                  </tr>
                </thead>

                <tbody>

                  {activity.length > 0 ? (

                    activity.map((row, index) => (

                      <tr key={row._id || row.id || index}>

                        <td>{index + 1}</td>

                        <td>
                          {row.at
                            ? formatTimestampIST(row.at)
                            : "—"}
                        </td>

                        <td>
                          <span className="website-activity-actor">
                            <UserRound size={15} />
                            {row.actorUserId || "—"}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`website-action-badge ${getActionClass(
                              row.action || ""
                            )}`}
                          >
                            <ActionIcon action={row.action || ""} />
                            {formatAction(row.action || "")}
                          </span>
                        </td>

                        <td>
                          <span className="website-entity-name">
                            <FileText size={15} />
                            {row.entity || "—"}
                          </span>
                        </td>

                        <td>
                          {row.entityId || "—"}
                        </td>

                        <td>
                          <Link
                            to={PATHS.ADMIN.AUDIT_LOG}
                            className="website-activity-view"
                            title="View audit log"
                            aria-label={`View activity ${index + 1}`}
                          >
                            <Eye size={17} />
                          </Link>
                        </td>

                      </tr>

                    ))

                  ) : (

                    <tr>
                      <td colSpan="7" className="text-center">
                        No recent website activity available.
                      </td>
                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </section>

        </>
      </DataState>

    </div>
  );
}