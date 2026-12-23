
import { Link } from "react-router-dom";
import { PATHS } from "../../../routes/paths.js";

// Temporary preview data
const data = {
  pages: 9,

  news: {
    Published: 5,
    Draft: 2,
    Archived: 1
  },

  faqs: {
    Published: 8,
    Draft: 2,
    Archived: 0
  },

  stories: {
    Published: 6,
    Draft: 1,
    Archived: 0
  },

  partners: {
    Published: 7,
    Draft: 2,
    Archived: 1
  },

  messages: 4,

  activity: [
    [
      "22 Dec 2026, 10:30 AM",
      "Administrator",
      "News Updated",
      "News",
      "NW003"
    ],
    [
      "22 Dec 2026, 09:45 AM",
      "Administrator",
      "Page Updated",
      "Page",
      "About"
    ],
    [
      "21 Dec 2026, 03:20 PM",
      "Administrator",
      "FAQ Created",
      "FAQ",
      "FAQ008"
    ],
    [
      "21 Dec 2026, 12:10 PM",
      "Administrator",
      "Story Published",
      "Story",
      "ST006"
    ],
    [
      "20 Dec 2026, 11:00 AM",
      "Administrator",
      "Partner Created",
      "Partner",
      "PT007"
    ]
  ]
};

// Dashboard statistics
const stats = [
  ["Pages", data.pages, "Total website pages"],
  ["News", data.news.Published, "Published news"],
  ["FAQs", data.faqs.Published, "Published FAQs"],
  ["Stories", data.stories.Published, "Published stories"],
  ["Partners", data.partners.Published, "Published partners"],
  ["Contact Messages", data.messages, "Unread messages"]
];

// Website content navigation
const contentTypes = [
  ["News and Events", "news", PATHS.ADMIN.WEBSITE_NEWS],
  ["FAQs", "faqs", PATHS.ADMIN.WEBSITE_FAQS],
  ["Success Stories", "stories", PATHS.ADMIN.WEBSITE_STORIES],
  ["Partner Companies", "partners", PATHS.ADMIN.WEBSITE_PARTNERS]
];

export default function WebsiteDashboard() {
  return (
    <div className="stack">

      {/* PAGE HEADING */}
      <div>
        <h1>Website Dashboard</h1>
        <p className="muted">
          Manage and monitor your college website content.
        </p>
      </div>

      {/* STATISTICS CARDS */}
      <div className="auto-grid">
        {stats.map(([label, value, description]) => (
          <div className="card" key={label}>
            <h3>{label}</h3>

            <div className="stat">
              {value}
            </div>

            <p className="muted">
              {description}
            </p>
          </div>
        ))}
      </div>

      {/* QUICK ACTIONS */}
      <section className="card">
        <h3>Quick Actions</h3>

        <div className="row">
          <Link to={PATHS.ADMIN.WEBSITE_PAGES}>
            Manage Pages
          </Link>

          <Link to={PATHS.ADMIN.WEBSITE_NEWS}>
            Manage News
          </Link>

          <Link to={PATHS.ADMIN.WEBSITE_FAQS}>
            Manage FAQs
          </Link>

          <Link to={PATHS.ADMIN.WEBSITE_STORIES}>
            Manage Stories
          </Link>

          <Link to={PATHS.ADMIN.WEBSITE_PARTNERS}>
            Manage Partners
          </Link>

          <Link to={PATHS.ADMIN.WEBSITE_MESSAGES}>
            View Messages
          </Link>
        </div>
      </section>

      {/* CONTENT STATUS */}
      <section className="card">
        <h3>Content Status</h3>

        <div className="stack">
          {contentTypes.map(([label, key, path]) => (
            <div className="row" key={key}>
              <strong>{label}</strong>

              <span>
                Published: {data[key].Published}
              </span>

              <span>
                Draft: {data[key].Draft}
              </span>

              <span>
                Archived: {data[key].Archived}
              </span>

              <Link to={path}>
                Manage
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* RECENT WEBSITE ACTIVITY */}
      <section className="card">
        <h3>Recent Website Activity</h3>

        <div className="scroll-x">
          <table className="table">

            <thead>
              <tr>
                <th>#</th>
                <th>Timestamp (IST)</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Content Type</th>
                <th>Item</th>
              </tr>
            </thead>

            <tbody>
              {data.activity.map((item, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>

                  {item.map((value, i) => (
                    <td key={i}>
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>

          </table>
        </div>
      </section>

    </div>
  );
}
