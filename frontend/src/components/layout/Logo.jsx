import { Link } from "react-router-dom";
import logoImg from "../../assets/logos/aisc-logo.png";

// Brand mark. ONE place for the logo: when the real AISC logo file arrives, change only this file
// (put the image in src/assets/logos/aisc-logo.png and use <img> here).
export function LogoMark({ size = 40 }) {
  return (
    <span className="grid flex-none place-items-center overflow-hidden rounded-full bg-white shadow-sm ring-2 ring-ice-300" style={{ width: size, height: size }} aria-hidden="true">
      <img src={logoImg} alt="" className="h-full w-full object-contain p-[7%]" />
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
