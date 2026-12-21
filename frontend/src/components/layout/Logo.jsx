import { Link } from "react-router-dom";

// Brand mark. ONE place for the logo: when the real AISC logo file arrives, change only this file
// (put the image in src/assets/logos/aisc-logo.png and use <img> here).
export function LogoMark({ size = 40 }) {
  return (
    <span className="flex flex-none items-center justify-center rounded-full border-2 border-ice-400 bg-white font-extrabold text-navy-800" style={{ width: size, height: size, fontSize: size * 0.3 }} aria-hidden="true">
      AISC
    </span>
  );
}

export default function Logo({ to = "/", subtitle = "OJT Portal", inline = false }) {
  if (inline) {
    // Dashboard topbar (design v2.1): emblem + "AISC OJT Portal" on one line.
    return (
      <Link to={to} className="flex items-center gap-3 text-white no-underline hover:no-underline" aria-label="AISC OJT Portal home">
        <LogoMark size={44} />
        <span className="hidden whitespace-nowrap text-xl font-extrabold leading-tight text-white sm:inline">AISC OJT Portal</span>
      </Link>
    );
  }
  return (
    <Link to={to} className="flex items-center gap-3 text-white no-underline hover:no-underline" aria-label="AISC OJT Portal home">
      <LogoMark />
      <span className="leading-tight">
        <span className="block text-base font-extrabold text-white">AISC</span>
        <span className="block text-caption font-medium text-on-dark">{subtitle}</span>
      </span>
    </Link>
  );
}
