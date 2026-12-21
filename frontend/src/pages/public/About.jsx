import { Link } from "react-router-dom";
import { Award, BookOpen, Briefcase, ChevronRight, Eye, ExternalLink, GraduationCap, Handshake, Layers, Lightbulb, Target, TrendingUp, Users } from "lucide-react";
import usePublicContent from "../../hooks/usePublicContent.js";
import { getPage } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";
import { PATHS } from "../../routes/paths.js";
import { Loader, ErrorState, PlainTextView } from "../../components/common";
import campus from "../../assets/campus-banner.jpg";

// OWNER: Junaid
// Route: /about   Layout of the About Us reference image.
// API (P2 GET /public/pages/about) gives 3 fixed sections: intro, vision, department. Admin edits their title, text and image.
//   department -> "About the College" block      intro  -> "Our OJT Initiative" block      vision -> "Our Vision" card
// Fixed UI labels (like menu names, same idea as the overview cards on Home): college facts strip, 3 OJT feature cards,
// Mission card and the 5 core values. The blueprint has no admin key for them (keys cannot be invented, Part E).
// Optional: set VITE_COLLEGE_URL in .env to show the "Visit College Website" button.
const COLLEGE_URL = import.meta.env.VITE_COLLEGE_URL || "";

const COLLEGE_FACTS = [
  { icon: GraduationCap, label: "Established", value: "1991" },
  { icon: Users, label: "BCA Department", value: "Since 2004" },
  { icon: BookOpen, label: "Affiliated to", value: "SPPU" },
  { icon: Award, label: "Accredited", value: "Institution" },
];

const OJT_FEATURES = [
  { icon: Briefcase, tone: "bg-tint-blue-chip text-tint-blue-icon", title: "Industry Exposure", text: "Connects students with real OJT opportunities." },
  { icon: Layers, tone: "bg-tint-purple-chip text-tint-purple-icon", title: "Structured Learning", text: "Manage attendance, weekly diary, evaluation and reports." },
  { icon: Award, tone: "bg-tint-pink-chip text-tint-pink-icon", title: "Certification", text: "Complete 120 training hours, get evaluated (100 marks) and receive an OJT certificate." },
];

const MISSION = "To provide a structured, transparent and industry-aligned OJT process that enhances students' practical knowledge and employability.";

const CORE_VALUES = [
  { icon: GraduationCap, tone: "bg-tint-blue-chip text-tint-blue-icon", title: "Student First", text: "Focus on student growth and success." },
  { icon: Handshake, tone: "bg-tint-green-chip text-tint-green-icon", title: "Industry Collaboration", text: "Build strong and lasting industry ties." },
  { icon: Users, tone: "bg-tint-purple-chip text-tint-purple-icon", title: "Integrity", text: "Maintain fairness, transparency and trust." },
  { icon: Lightbulb, tone: "bg-tint-blue-chip text-tint-blue-icon", title: "Innovation", text: "Encourage practical and solution-oriented learning." },
  { icon: TrendingUp, tone: "bg-tint-pink-chip text-tint-pink-icon", title: "Excellence", text: "Strive for continuous improvement and quality." },
];

function SectionTitle({ children }) {
  return (
    <div className="mb-5">
      <h2 className="m-0">{children}</h2>
      <span className="mt-2 block h-1 w-12 rounded-pill bg-cyan-400" aria-hidden="true" />
    </div>
  );
}

function Hero() {
  return (
    <section className="hero-band relative overflow-hidden bg-gradient-to-r from-navy-950 via-navy-800 to-navy-700">
      <div className="container-page grid items-center gap-8 py-12 lg:grid-cols-2">
        <div>
          <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-sm text-on-dark">
            <Link to={PATHS.PUBLIC.HOME} className="text-on-dark no-underline hover:underline">Home</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">About Us</span>
          </nav>
          <h1 className="mb-4 mt-0 text-4xl font-extrabold leading-tight text-white">About Us</h1>
          <p className="m-0 max-w-xl text-on-dark">Learn about Abeda Inamdar Senior College, our OJT initiative, and our commitment to industry-ready education.</p>
        </div>
        <div className="relative hidden h-64 lg:block">
          <img
            src={campus}
            alt="Abeda Inamdar Senior College campus"
            className="h-full w-full rounded-lg object-cover object-center"
            style={{ WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 28%, #000 100%)", maskImage: "linear-gradient(to right, transparent 0%, #000 28%, #000 100%)" }}
          />
        </div>
      </div>
    </section>
  );
}

function CollegeBlock({ section }) {
  return (
    <section className="container-page grid items-start gap-8 py-10 lg:grid-cols-2">
      <div>
        {section ? (
          <>
            <SectionTitle>{section.title}</SectionTitle>
            <PlainTextView text={section.body} />
          </>
        ) : null}
        {COLLEGE_URL && (
          <a href={COLLEGE_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-md border border-brand-500 px-4 py-2 text-sm font-semibold text-link no-underline hover:no-underline">
            Visit College Website <ExternalLink size={16} aria-hidden="true" />
          </a>
        )}
      </div>
      <dl className="m-0 grid grid-cols-2 gap-4 rounded-lg border border-line bg-tint-blue-bg p-5 sm:grid-cols-4">
        {COLLEGE_FACTS.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex flex-col items-center gap-1 text-center">
            <Icon size={28} className="text-tint-blue-icon" aria-hidden="true" />
            <dt className="text-caption text-muted">{label}</dt>
            <dd className="m-0 text-sm font-bold text-heading">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function OjtBlock({ section }) {
  const img = assetUrl(section?.imageUrl);
  return (
    <section className="container-page py-10">
      <div className={`grid items-start gap-8 ${img ? "lg:grid-cols-2" : ""}`}>
        {img && <img src={img} alt="" className="h-72 w-full rounded-lg object-cover shadow-card" />}
        <div>
          {section && (
            <>
              <SectionTitle>{section.title}</SectionTitle>
              <PlainTextView text={section.body} />
            </>
          )}
          <ul className="m-0 mt-4 grid list-none gap-3 p-0">
            {OJT_FEATURES.map(({ icon: Icon, tone, title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <span className={`grid h-11 w-11 flex-none place-items-center rounded-lg ${tone}`}><Icon size={22} aria-hidden="true" /></span>
                <span>
                  <span className="block text-sm font-bold text-heading">{title}</span>
                  <span className="block text-caption text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function MissionVision({ vision }) {
  return (
    <section className="container-page py-6">
      <div className="grid gap-6 rounded-lg border border-line bg-tint-blue-bg p-6 md:grid-cols-2">
        <article className="flex items-start gap-4">
          <span className="grid h-12 w-12 flex-none place-items-center rounded-lg bg-tint-blue-chip text-tint-blue-icon"><Target size={24} aria-hidden="true" /></span>
          <div>
            <h2 className="m-0 mb-2 text-xl">Our Mission</h2>
            <p className="m-0 text-body">{MISSION}</p>
          </div>
        </article>
        {vision && (
          <article className="flex items-start gap-4 md:border-l md:border-line md:pl-6">
            <span className="grid h-12 w-12 flex-none place-items-center rounded-lg bg-tint-blue-chip text-tint-blue-icon"><Eye size={24} aria-hidden="true" /></span>
            <div>
              <h2 className="m-0 mb-2 text-xl">{vision.title}</h2>
              <PlainTextView text={vision.body} />
            </div>
          </article>
        )}
      </div>
    </section>
  );
}

function CoreValues() {
  return (
    <section className="container-page py-10">
      <SectionTitle>Our Core Values</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {CORE_VALUES.map(({ icon: Icon, tone, title, text }) => (
          <article key={title} className="card card-hover flex flex-col items-center gap-2 text-center">
            <span className={`grid h-12 w-12 place-items-center rounded-lg ${tone}`}><Icon size={24} aria-hidden="true" /></span>
            <h3 className="m-0 text-sm font-bold text-heading">{title}</h3>
            <p className="m-0 text-caption text-muted">{text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function About() {
  const { data, loading, error, reload } = usePublicContent(() => getPage("about"), []);
  const find = (key) => data?.sections?.find((s) => s.key === key) || null;
  return (
    <>
      <Hero />
      {loading && <div className="container-page py-10"><Loader text="Loading..." /></div>}
      {error && <div className="container-page py-10"><ErrorState message={error} onRetry={reload} /></div>}
      {data && (
        <>
          <CollegeBlock section={find("department")} />
          <OjtBlock section={find("intro")} />
          <MissionVision vision={find("vision")} />
          <CoreValues />
        </>
      )}
    </>
  );
}
