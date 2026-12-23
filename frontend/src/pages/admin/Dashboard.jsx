
import { Link } from "react-router-dom";
import {
  GraduationCap,
  Building2,
  BriefcaseBusiness,
  CircleCheck,
  TrendingUp,
  CalendarDays,
  Clock3,
  ArrowRight,
  UserRoundPlus,
  Upload,
  Settings,
  CircleCheckBig,
  Users,
  PencilLine,
  FileText,
} from "lucide-react";

import { PATHS } from "../../routes/paths.js";

// Dashboard demonstration data.
// These values will be connected to the real database later.

const statistics = [
  {
    title: "Total Students",
    value: "248",
    growth: "+6%",
    description: "vs. last month",
    icon: GraduationCap,
    color: "blue",
    link: PATHS.ADMIN.USERS,
  },
  {
    title: "Total Companies",
    value: "42",
    growth: "+12%",
    description: "vs. last month",
    icon: Building2,
    color: "purple",
    link: PATHS.ADMIN.USERS,
  },
  {
    title: "Total Placements",
    value: "186",
    growth: "+8%",
    description: "vs. last month",
    icon: BriefcaseBusiness,
    color: "green",
    link: PATHS.ADMIN.ANALYTICS,
  },
  {
    title: "Completed OJT",
    value: "42",
    growth: "+20%",
    description: "vs. last month",
    icon: CircleCheck,
    color: "orange",
    link: PATHS.ADMIN.ANALYTICS,
  },
];

const trendData = [
  { month: "Jan", value: 70 },
  { month: "Feb", value: 90 },
  { month: "Mar", value: 105 },
  { month: "Apr", value: 130 },
  { month: "May", value: 150 },
  { month: "Jun", value: 172 },
];

const programs = [
  { name: "BS Computer Science", count: 67, percent: 36, color: "blue" },
  { name: "BS Software Engineering", count: 52, percent: 28, color: "purple" },
  { name: "BS Information Technology", count: 41, percent: 22, color: "green" },
  { name: "Other Programs", count: 26, percent: 14, color: "yellow" },
];

const activities = [
  {
    title: "OJT placement completed",
    user: "Ayesha Khan",
    time: "Dec 14, 2026, 11:24 AM",
    icon: CircleCheckBig,
    color: "green",
  },
  {
    title: "New company registered",
    user: "TechNova Ltd.",
    time: "Dec 14, 2026, 10:15 AM",
    icon: UserRoundPlus,
    color: "blue",
  },
  {
    title: "Student profile updated",
    user: "Muhammad Ali",
    time: "Dec 13, 2026, 05:30 PM",
    icon: PencilLine,
    color: "purple",
  },
  {
    title: "New OJT application submitted",
    user: "Zainab Fatima",
    time: "Dec 13, 2026, 02:20 PM",
    icon: FileText,
    color: "orange",
  },
];

// SVG line chart.
function PlacementTrendChart() {
  const width = 560;
  const height = 205;
  const left = 42;
  const right = 18;
  const top = 18;
  const bottom = 34;

  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const points = trendData.map((item, index) => ({
    x: left + (chartWidth / (trendData.length - 1)) * index,
    y: top + chartHeight - (item.value / 200) * chartHeight,
    ...item,
  }));

  const linePath = points
    .map((point, index) =>
      `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const areaPath = [
    linePath,
    `L ${points[points.length - 1].x} ${top + chartHeight}`,
    `L ${points[0].x} ${top + chartHeight}`,
    "Z",
  ].join(" ");

  return (
    <div className="dashboard-chart-scroll">
      <svg
        className="dashboard-line-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="OJT placements trend from January to June"
      >
        <defs>
          <linearGradient id="placementArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3982e8" stopOpacity=".25" />
            <stop offset="100%" stopColor="#3982e8" stopOpacity=".02" />
          </linearGradient>
        </defs>

        {[0, 40, 80, 120, 160, 200].map((value) => {
          const y = top + chartHeight - (value / 200) * chartHeight;

          return (
            <g key={value}>
              <line
                x1={left}
                y1={y}
                x2={width - right}
                y2={y}
                className="chart-grid-line"
              />
              <text
                x={left - 10}
                y={y + 4}
                textAnchor="end"
                className="chart-axis-label"
              >
                {value}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#placementArea)" />

        <path
          d={linePath}
          fill="none"
          stroke="#347fe1"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point) => (
          <g key={point.month}>
            <circle
              cx={point.x}
              cy={point.y}
              r="4"
              fill="#ffffff"
              stroke="#347fe1"
              strokeWidth="2.5"
            />
            <text
              x={point.x}
              y={height - 8}
              textAnchor="middle"
              className="chart-axis-label chart-month-label"
            >
              {point.month}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// SVG donut chart.
function ProgramDonutChart() {
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <div className="program-chart">
      <div className="donut-wrap">
        <svg
          viewBox="0 0 180 180"
          role="img"
          aria-label="186 placements distributed across four programs"
        >
          {programs.map((program) => {
            const length = (program.percent / 100) * circumference;
            const currentOffset = offset;

            offset += length;

            return (
              <circle
                key={program.name}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                strokeWidth="22"
                strokeLinecap="butt"
                className={`donut-segment donut-${program.color}`}
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-currentOffset}
                transform="rotate(-90 90 90)"
              />
            );
          })}
        </svg>

        <div className="donut-center">
          <strong>186</strong>
          <span>Placements</span>
        </div>
      </div>

      <div className="program-legend">
        {programs.map((program) => (
          <div className="program-legend-item" key={program.name}>
            <span className={`legend-dot legend-${program.color}`} />

            <span className="program-name">{program.name}</span>

            <strong>{program.percent}%</strong>

            <span className="program-count">({program.count})</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <div className="dashboard-page">

      {/* Dashboard heading
      <div className="dashboard-heading">
        <div>
          <h2>Admin Dashboard</h2>
          <p>
            Overview of OJT portal activities, users, and placements.
          </p>
        </div>
      </div> }

      {/* Statistics cards */}
      <section className="dashboard-stats">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              to={item.link}
              className={`dashboard-stat-card stat-${item.color}`}
              key={item.title}
            >
              <div className="stat-icon-box">
                <Icon size={31} strokeWidth={2} />
              </div>

              <div className="stat-information">
                <span className="stat-title">{item.title}</span>
                <strong className="stat-value">{item.value}</strong>

                <div className="stat-growth">
                  <TrendingUp size={15} />
                  <strong>{item.growth}</strong>
                </div>

                <span className="stat-description">
                  {item.description}
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Charts */}
      <section className="dashboard-charts">

        <div className="dashboard-panel trend-panel">
          <div className="dashboard-panel-heading">
            <h3>
              <TrendingUp size={21} />
              OJT Placements Trend
            </h3>

            <span className="dashboard-range-label">
              <CalendarDays size={15} />
              Last 6 Months
            </span>
          </div>

          <PlacementTrendChart />
        </div>

        <div className="dashboard-panel program-panel">
          <div className="dashboard-panel-heading">
            <h3>
              <BriefcaseBusiness size={21} />
              Placements by Program
            </h3>
          </div>

          <ProgramDonutChart />
        </div>

      </section>

      {/* Recent Activity and Quick Actions */}
      <section className="dashboard-bottom">

        {/* Recent Activity */}
        <div className="dashboard-panel recent-panel">
          <div className="dashboard-panel-heading">
            <h3>
              <Clock3 size={21} />
              Recent Activity
            </h3>

            <Link
              to={PATHS.ADMIN.AUDIT_LOG}
              className="dashboard-view-all"
            >
              View All
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="activity-table-wrap">
            <table className="activity-table">
              <thead>
                <tr>
                  <th>Activity</th>
                  <th>User</th>
                  <th>Time</th>
                </tr>
              </thead>

              <tbody>
                {activities.map((activity) => {
                  const Icon = activity.icon;

                  return (
                    <tr key={activity.title}>
                      <td>
                        <div className="activity-title-cell">
                          <span className={`activity-icon activity-${activity.color}`}>
                            <Icon size={17} />
                          </span>

                          <strong>{activity.title}</strong>
                        </div>
                      </td>

                      <td>{activity.user}</td>

                      <td className="activity-time">{activity.time}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="dashboard-panel quick-panel">
          <div className="dashboard-panel-heading">
            <h3>
              <TrendingUp size={21} />
              Quick Actions
            </h3>
          </div>

          <div className="quick-actions-grid">

            <Link to={PATHS.ADMIN.USERS} className="quick-action quick-blue">
              <span>
                <UserRoundPlus size={29} />
              </span>
              <strong>Add User</strong>
            </Link>

            <Link to={PATHS.ADMIN.USERS} className="quick-action quick-purple">
              <span>
                <Building2 size={29} />
              </span>
              <strong>Add Company</strong>
            </Link>

            <Link to={PATHS.ADMIN.EXPORT_DATA} className="quick-action quick-green">
              <span>
                <Upload size={29} />
              </span>
              <strong>Export Data</strong>
            </Link>

            <Link to={PATHS.ADMIN.SETTINGS} className="quick-action quick-yellow">
              <span>
                <Settings size={29} />
              </span>
              <strong>System Settings</strong>
            </Link>

          </div>
        </div>

      </section>

      {/* <p className="dashboard-demo-note">
        Dashboard currently displays sample data for layout development.
      </p> */}

    </div>
  );
}
