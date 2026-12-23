
import {
  GraduationCap,
  Building2,
  Users,
  ClipboardCheck,
  BookOpen,
  Award,
} from "lucide-react";

// OJT Portal Overview Cards
const OVERVIEW = [
  {
    icon: GraduationCap,
    tone: "bg-blue-100 text-blue-600",
    title: "Student Management",
    text: "Students can register, manage their profiles and explore available OJT opportunities.",
  },
  {
    icon: Building2,
    tone: "bg-green-100 text-green-600",
    title: "Company Management",
    text: "Companies can register, post opportunities and manage student applications.",
  },
  {
    icon: Users,
    tone: "bg-purple-100 text-purple-600",
    title: "Mentor Support",
    text: "Mentors guide students, review their progress and provide feedback.",
  },
  {
    icon: ClipboardCheck,
    tone: "bg-orange-100 text-orange-600",
    title: "Attendance Tracking",
    text: "Track student attendance and monitor completed OJT working hours.",
  },
  {
    icon: BookOpen,
    tone: "bg-pink-100 text-pink-600",
    title: "Weekly Reports",
    text: "Students can submit weekly diaries and reports about their OJT activities.",
  },
  {
    icon: Award,
    tone: "bg-yellow-100 text-yellow-600",
    title: "Certificates",
    text: "Manage student evaluations and OJT completion certificates.",
  },
];

// Section Heading
function SectionTitle({ children }) {
  return (
    <h2 className="mb-8 text-2xl font-bold text-heading">
      {children}
    </h2>
  );
}

// Overview Component
function Overview() {
  return (
    <section className="container-page py-10">
      <SectionTitle>OJT Portal Overview</SectionTitle>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {OVERVIEW.map(({ icon: Icon, tone, title, text }) => (
          <article
            key={title}
            className="card flex items-start gap-4"
          >
            <span
              className={`grid h-12 w-12 flex-none place-items-center rounded-lg ${tone}`}
            >
              <Icon size={24} aria-hidden="true" />
            </span>

            <div>
              <h3 className="mb-2 mt-0 text-base font-bold text-heading">
                {title}
              </h3>

              <p className="m-0 text-sm text-body">
                {text}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

// Home Page - Default Export
export default function Home() {
  return (
    <main>
      <Overview />
    </main>
  );
}
