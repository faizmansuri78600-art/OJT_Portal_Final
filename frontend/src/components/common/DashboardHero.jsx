import { cn } from "../../utils/cn.js";

// First block of EVERY role's Dashboard page (design v2.1). Other pages use <PageHeader>.
//   <DashboardHero title="Student Dashboard" greeting={`Welcome back, ${user.name}`} subtitle="Track your OJT journey and progress." />
// The campus photo is ONE file for all roles: src/assets/campus-banner.jpg (replace the file, never the component).
import campusBanner from "../../assets/campus-banner.jpg";

export default function DashboardHero({ title, greeting, subtitle, className }) {
  return (
    <div className={cn("hero-card", className)}>
      <img src={campusBanner} alt="" aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[48%] object-cover object-left md:block" />
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[48%] bg-gradient-to-r from-surface via-transparent to-transparent md:block" aria-hidden="true" />
      <div className="relative min-w-0 px-5 py-4 md:max-w-[58%]">
        <h1 className="m-0 text-h1 font-extrabold">{title}</h1>
        <span className="title-underline" aria-hidden="true" />
        {greeting && <h2 className="m-0 text-h2">{greeting}</h2>}
        {subtitle && <p className="mb-0 mt-1 text-base text-body">{subtitle}</p>}
      </div>
    </div>
  );
}
