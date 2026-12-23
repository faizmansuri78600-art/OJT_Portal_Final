// Round initials avatar. Real photos come from the API (never hard-coded).
export default function Avatar({ name = "", size = 36 }) {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "U";
  return (
    <span className="grid flex-none place-items-center rounded-full bg-portal-card font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
      {initials}
    </span>
  );
}
