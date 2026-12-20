import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, BarChart3, BookOpen, Briefcase, Building2, CalendarCheck, ClipboardList, FileCheck, FileText, GraduationCap, LogIn, Newspaper, Pencil, Search, ShieldCheck, Star, UserCheck, UserPlus, Users } from "lucide-react";
import usePublicContent from "../../hooks/usePublicContent.js";
import { getPage, listPublicNews, listPublicPartners } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";
import { newsDetailPath, PATHS } from "../../routes/paths.js";
import { Loader, ErrorState } from "../../components/common";
import { formatDateIST } from "../../utils/formatDate.js";
import campus from "../../assets/login-campus.jpg";

// OWNER: Junaid
// Route: /   Layout of design-system/reference (hero, overview, OJT journey, news, partners).
// Hero text and image, news and partners come from the API (P2, P3, P7). The overview cards and journey steps below are fixed UI labels of the portal, like menu names.
// Full class names (Tailwind cannot build class names from variables)
const TONES = {
  blue: "bg-tint-blue-chip text-tint-blue-icon",
  purple: "bg-tint-purple-chip text-tint-purple-icon",
  green: "bg-tint-green-chip text-tint-green-icon",
  pink: "bg-tint-pink-chip text-tint-pink-icon",
};
const OVERVIEW = [
  { icon: Briefcase, tone: TONES.blue, title: "OJT Opportunities", text: "Browse and discover company opportunities." },
  { icon: FileText, tone: TONES.purple, title: "Applications", text: "Apply for suitable OJT opportunities." },
  { icon: CalendarCheck, tone: TONES.green, title: "Digital Attendance", text: "Track and maintain your training hours." },
  { icon: BookOpen, tone: TONES.blue, title: "Weekly Diary", text: "Submit weekly progress and learnings." },
  { icon: Award, tone: TONES.pink, title: "Evaluation & Certification", text: "Get evaluated (100 marks) and receive your certificate." },
  { icon: BarChart3, tone: TONES.blue, title: "Reports", text: "Track progress and view evaluation reports." },
];
const JOURNEY = [
  { icon: UserPlus, title: "Register", text: "Create your account on the portal." },
  { icon: LogIn, title: "Login", text: "A single login for students, companies, mentors, coordinators and admin." },
  { icon: Search, title: "Explore", text: "Find or post suitable OJT opportunities." },
  { icon: Pencil, title: "Apply", text: "Submit your application." },
  { icon: Users, title: "Mentor", text: "Get a faculty mentor assigned by the college." },
  { icon: Star, title: "Evaluate", text: "Performance evaluation (100 marks)." },
  { icon: FileCheck, title: "Get Certificate", text: "Receive your OJT certificate after completion." },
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
  const { data, loading, reload } = usePublicContent(() => getPage("home"), []);
  const hero = data?.sections?.find((s) => s.key === "hero") || (!loading ? FALLBACK_HERO : null);
  const words = (hero?.title || "").split(" ");
  const split = Math.max(0, words.length - 2); // last two words get the cyan highlight
  return (
    <section className="hero-band relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-800 to-navy-700">
      <div className="pointer-events-none absolute -right-24 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand-500/25 blur-3xl" aria-hidden="true" />
      <div className="container-page relative grid items-center gap-10 pb-28 pt-14 lg:grid-cols-2">
        <div>
          {loading && <Loader text="Loading..." />}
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
  return (
    <section className="container-page py-10">
      <SectionTitle action={<Link to={PATHS.PUBLIC.NEWS} className="inline-flex items-center gap-1 text-sm font-semibold text-link">View all <ArrowRight size={16} aria-hidden="true" /></Link>}>Latest News & Events</SectionTitle>
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && !data.items.length && <p className="text-muted">No news published yet.</p>}
      {data && data.items.length > 0 && (
        <div className="grid gap-5 md:grid-cols-3">
          {data.items.map((n) => (
            <Link key={n._id} to={newsDetailPath(n._id)} className="card card-hover flex gap-4 no-underline hover:no-underline">
              {n.coverUrl
                ? <img src={assetUrl(n.coverUrl)} alt="" className="h-20 w-24 flex-none rounded-md object-cover" />
                : <span className="grid h-20 w-24 flex-none place-items-center rounded-md bg-tint-blue-chip text-tint-blue-icon"><Newspaper size={28} aria-hidden="true" /></span>}
              <span className="min-w-0">
                <span className="block text-sm font-bold text-heading">{n.title}</span>
                <span className="mt-1 block text-caption text-muted">{formatDateIST(n.publishedOn)}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function Partners() {
  const { data } = usePublicContent(() => listPublicPartners(), []);
  if (!data || !data.length) return null;
  return (
    <section className="container-page pb-10">
      <SectionTitle>Our Partner Companies</SectionTitle>
      <div className="flex flex-wrap gap-4">
        {data.map((p) => {
          const inner = <>{p.logoUrl && <img src={assetUrl(p.logoUrl)} alt="" className="h-8 w-auto" />}<span className="text-sm font-semibold text-heading">{p.name}</span></>;
          const cls = "card flex items-center gap-3 py-3 no-underline hover:no-underline";
          return p.website
            ? <a key={p._id} href={p.website} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
            : <span key={p._id} className={cls}>{inner}</span>;
        })}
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
      <Roles />
      <Journey />
      <LatestNews />
      <Partners />
      <FinalCta />
    </>
  );
}
