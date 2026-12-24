import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, BookOpen, Building2, CalendarCheck, ClipboardCheck, ClipboardList, GraduationCap, LogIn, Pencil, Search, ShieldCheck, UserCheck, UserPlus, Users } from "lucide-react";
import usePublicContent from "../../hooks/usePublicContent.js";
import { getPage, listPublicNews, listPublicPartners } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";
import { newsDetailPath, PATHS } from "../../routes/paths.js";
import { Loader, ErrorState } from "../../components/common";
import { formatDateIST } from "../../utils/formatDate.js";
import campus from "../../assets/login-campus.jpg";

// OJT Portal Overview Cards
const OVERVIEW = [
  {
    icon: GraduationCap,
    tone: "bg-tint-blue-chip text-tint-blue-icon",
    title: "Student Management",
    text: "Students can register, manage their profiles and explore available OJT opportunities.",
  },
  {
    icon: Building2,
    tone: "bg-tint-green-chip text-tint-green-icon",
    title: "Company Management",
    text: "Companies can register, post opportunities and manage student applications.",
  },
  {
    icon: Users,
    tone: "bg-tint-purple-chip text-tint-purple-icon",
    title: "Mentor Support",
    text: "Mentors guide students, review their progress and provide feedback.",
  },
  {
    icon: ClipboardCheck,
    tone: "bg-tint-blue-chip text-tint-blue-icon",
    title: "Attendance Tracking",
    text: "Track student attendance and monitor completed OJT working hours.",
  },
  {
    icon: BookOpen,
    tone: "bg-tint-pink-chip text-tint-pink-icon",
    title: "Weekly Reports",
    text: "Students can submit weekly diaries and reports about their OJT activities.",
  },
  {
    icon: Award,
    tone: "bg-tint-purple-chip text-tint-purple-icon",
    title: "Certificates",
    text: "Manage student evaluations and OJT completion certificates.",
  },
];

const JOURNEY = [
  { icon: UserPlus, title: "Register", text: "Create your student account." },
  { icon: ShieldCheck, title: "Get Verified", text: "The coordinator verifies you." },
  { icon: Search, title: "Apply", text: "Browse and apply for OJT." },
  { icon: UserCheck, title: "Selection", text: "Accept the company offer." },
  { icon: CalendarCheck, title: "Attendance", text: "Log your training hours." },
  { icon: Pencil, title: "Diary & Report", text: "Submit weekly diary and report." },
  { icon: Award, title: "Certificate", text: "Get evaluated and certified." },
];

// Fixed portal names (design-system content rules). One login, five portals.
const ROLES = [
  { icon: GraduationCap, title: "Student Portal", text: "Explore, apply, log attendance and get certified." },
  { icon: Building2, title: "Company Portal", text: "Post OJT roles and review applicants." },
  { icon: UserCheck, title: "Faculty Mentor Portal", text: "Guide students and review weekly diaries." },
  { icon: ClipboardList, title: "OJT Coordinator Portal", text: "Track placements, attendance and reports." },
  { icon: ShieldCheck, title: "HOD / Admin Portal", text: "Oversee the full OJT programme." },
];
// Shown only when the API cannot be reached, so the hero never looks broken. Real hero text always comes from the API (P2).
const FALLBACK_HERO = {
  title: "Industry\u2013Academic On-the-Job Training, made simple",
  body: "Find OJT opportunities, apply, log your training and get certified, all on one portal.",
};

function SectionTitle({ children, action }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div>
        <h2 className="m-0">{children}</h2>
        <span className="mt-2 block h-1 w-12 rounded-pill bg-cyan-400" aria-hidden="true" />
      </div>
      {action}
    </div>
  );
}

// Hero photo: uses the image from the API, but falls back to the campus photo when it is missing, broken
// or only a tiny placeholder (stretching a 100px image over the hero looks blurry/broken).
function HeroImage({ src }) {
  const [failed, setFailed] = useState(false);
  const url = src && !failed ? src : campus;
  const fade = "linear-gradient(to right, transparent 0%, #000 28%, #000 100%)";
  return (
    <div className="relative hidden h-72 lg:block xl:h-80">
      <img
        src={url}
        alt="Abeda Inamdar Senior College campus"
        className="h-full w-full rounded-lg object-cover object-center"
        style={{ WebkitMaskImage: fade, maskImage: fade }}
        onError={() => setFailed(true)}
        onLoad={(e) => { if (e.currentTarget.naturalWidth < 500) setFailed(true); }}
      />
    </div>
  );
}

function Hero() {
  const { data, loading, error, reload } = usePublicContent(() => getPage("home"), []);
  const hero = data?.sections?.find((s) => s.key === "hero") || (!loading ? FALLBACK_HERO : null);
  const words = (hero?.title || "").split(" ");
  const split = Math.max(0, words.length - 2); // last two words get the cyan highlight
  return (
    <section className="hero-band relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-800 to-navy-700">
      <div className="pointer-events-none absolute -right-24 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand-500/25 blur-3xl" aria-hidden="true" />
      <div className="container-page relative grid items-center gap-10 pb-28 pt-14 lg:grid-cols-2">
        <div>
          {loading && <Loader text="Loading..." />}
          {error && <ErrorState message={error} onRetry={reload} />}
          {hero && (
            <>
              <h1 className="mb-5 mt-0 font-display text-display text-white">
                {words.slice(0, split).join(" ")} <span className="text-cyan-300">{words.slice(split).join(" ")}</span>
              </h1>
              {(hero.body || "").split(/\n+/).filter(Boolean).map((p, i) => <p key={i} className="mb-3 mt-0 max-w-xl text-lg text-on-dark">{p}</p>)}
            </>
          )}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to={PATHS.AUTH.LOGIN} className="btn btn-primary-dark text-white no-underline hover:no-underline"><LogIn size={16} aria-hidden="true" />Login</Link>
            <Link to={`${PATHS.AUTH.REGISTER}?role=student`} className="btn btn-outline !border-[1.5px] !border-solid !border-ice-400 no-underline hover:no-underline">Student Registration</Link>
            <Link to={`${PATHS.AUTH.REGISTER}?role=company`} className="btn btn-accent no-underline hover:no-underline">Company Registration</Link>
          </div>
        </div>
        <HeroImage src={hero?.imageUrl ? assetUrl(hero.imageUrl) : ""} />
      </div>
    </section>
  );
}

// Overview Component
function Overview() {
  return (
    <section className="container-page relative z-10 -mt-14">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {OVERVIEW.map(({ icon: Icon, tone, title, text }) => (
          <article key={title} className="flex flex-col items-center gap-2 rounded-lg border border-line bg-surface p-4 text-center shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
            <span className={`grid h-12 w-12 place-items-center rounded-lg ${tone}`}><Icon size={24} aria-hidden="true" /></span>
            <h3 className="m-0 text-sm font-bold text-heading">{title}</h3>
            <p className="m-0 text-caption text-muted">{text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Roles() {
  return (
    <section className="container-page py-14">
      <div className="mb-8 text-center">
        <h2 className="m-0">One login, five portals</h2>
        <span className="mx-auto mt-2 block h-1 w-12 rounded-pill bg-cyan-400" aria-hidden="true" />
        <p className="mx-auto mb-0 mt-3 max-w-2xl text-body">Everyone involved in OJT works in the same place, each with a portal built for their role.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {ROLES.map(({ icon: Icon, title, text }) => (
          <Link key={title} to={PATHS.AUTH.LOGIN} className="group flex flex-col gap-3 rounded-lg bg-portal-card p-5 text-white no-underline shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-card-hover hover:no-underline">
            <span className="grid h-11 w-11 place-items-center rounded-md bg-navy-950/30 ring-1 ring-white/25"><Icon size={22} aria-hidden="true" /></span>
            <span className="text-base font-bold leading-snug text-white">{title}</span>
            <span className="text-caption font-medium text-on-dark">{text}</span>
            <span className="mt-auto inline-flex items-center gap-1 text-caption font-bold text-white">Login <ArrowRight size={14} className="transition group-hover:translate-x-0.5" aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Journey() {
  return (
    <section className="border-y border-line bg-surface py-14">
      <div className="container-page">
        <div className="mb-10 text-center">
          <h2 className="m-0">OJT Journey: How It Works</h2>
          <span className="mx-auto mt-2 block h-1 w-12 rounded-pill bg-cyan-400" aria-hidden="true" />
        </div>
        <ol className="m-0 grid list-none gap-8 p-0 sm:grid-cols-2 lg:grid-cols-7 lg:gap-4">
          {JOURNEY.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative flex flex-col items-center gap-2 text-center">
              {i < JOURNEY.length - 1 && <span className="absolute left-1/2 top-7 hidden h-0 w-full border-t-2 border-dashed border-line lg:block" aria-hidden="true" />}
              <span className="relative grid h-14 w-14 place-items-center rounded-full border-2 border-line bg-tint-blue-bg text-tint-blue-icon">
                <Icon size={24} aria-hidden="true" />
                <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-[11px] font-bold leading-none text-primary-fg">{i + 1}</span>
              </span>
              <span className="mt-1 text-sm font-bold text-heading">{title}</span>
              <span className="text-caption text-muted">{text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function LatestNews() {
  const { data, loading, error, reload } = usePublicContent(() => listPublicNews({ limit: 3 }), []);
  const items = data?.items || [];
  if (!loading && !error && items.length === 0) return null;
  return (
    <section className="container-page py-14">
      <SectionTitle action={<Link to={PATHS.PUBLIC.NEWS} className="text-sm font-bold text-link">View all</Link>}>Latest News</SectionTitle>
      {loading && <Loader text="Loading news..." />}
      {error && <ErrorState message={error} onRetry={reload} />}
      <div className="grid gap-4 md:grid-cols-3">
        {items.map((n) => (
          <Link key={n._id} to={newsDetailPath(n._id)} className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-5 no-underline shadow-card hover:shadow-card-hover hover:no-underline">
            <span className="text-caption font-bold text-link">{n.category}{n.publishedOn ? ` \u00b7 ${formatDateIST(n.publishedOn)}` : ""}</span>
            <span className="text-base font-bold text-heading">{n.title}</span>
            <span className="text-sm text-muted">{n.summary}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Partners() {
  const { data } = usePublicContent(() => listPublicPartners(), []);
  const partners = Array.isArray(data) ? data : data?.items || [];
  if (!partners.length) return null;
  return (
    <section className="container-page pb-14">
      <SectionTitle action={<Link to={PATHS.PUBLIC.PARTNERS} className="text-sm font-bold text-link">View all</Link>}>Our Partners</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {partners.map((p) => (
          <div key={p._id || p.name} className="flex flex-col items-center gap-2 rounded-lg border border-line bg-surface p-4 text-center shadow-card">
            {p.logoUrl ? <img src={assetUrl(p.logoUrl)} alt="" className="h-12 object-contain" /> : <Building2 size={32} aria-hidden="true" />}
            <span className="text-sm font-bold text-heading">{p.name || p.companyName}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="stats-band">
      <div className="container-page flex flex-col items-center gap-5 py-12 text-center">
        <h2 className="m-0 text-white">Ready to start your OJT?</h2>
        <p className="m-0 max-w-xl text-on-dark">Create your account in a minute, or login to continue where you left off.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to={PATHS.AUTH.LOGIN} className="btn btn-primary-dark text-white no-underline hover:no-underline"><LogIn size={16} aria-hidden="true" />Login</Link>
          <Link to={`${PATHS.AUTH.REGISTER}?role=student`} className="btn btn-outline !border-[1.5px] !border-solid !border-ice-400 no-underline hover:no-underline">Student Registration</Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Overview />
      <Journey />
      <Roles />
      <LatestNews />
      <Partners />
      <FinalCta />
    </>
  );
}
