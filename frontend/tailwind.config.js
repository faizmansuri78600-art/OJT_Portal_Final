// AISC OJT Portal: the ONLY Tailwind config. Do not edit without Faiz's approval (design system v2).
// theme.colors is REPLACED (not extended): default Tailwind colours (bg-blue-500, text-gray-700 ...) do not exist here.
// Use the semantic colours below. They switch automatically between light and dark mode,
// so pages NEVER use the `dark:` prefix.
const v = (name) => `rgb(var(${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
 safelist: [
  "badge-success",
  "badge-warning",
  "badge-danger",
  "badge-info",
  "badge-accent",
  "badge-neutral",
], // StatusBadge builds this class name at runtime
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      white: "#FFFFFF",

      // ---- SEMANTIC (theme aware). Use these in pages and components ----
      page: v("--c-page"),
      surface: v("--c-surface"),
      "surface-alt": v("--c-surface-alt"),
      line: v("--c-line"),
      heading: v("--c-heading"),
      body: v("--c-body"),
      muted: v("--c-muted"),
      link: v("--c-link"),
      band: v("--c-band"),
      "section-head": v("--c-section-head"),
      topbar: v("--c-topbar"),
      input: v("--c-input"),
      ring: v("--c-ring"),
      primary: { DEFAULT: v("--c-primary"), hover: v("--c-primary-hover"), fg: v("--c-on-primary") },
      sidebar: { DEFAULT: v("--c-sidebar"), hover: v("--c-sidebar-hover"), text: v("--c-sidebar-text"), muted: v("--c-sidebar-muted") },
      "tint-blue": { bg: v("--c-tint-blue-bg"), chip: v("--c-tint-blue-chip"), icon: v("--c-tint-blue-icon") },
      "tint-purple": { bg: v("--c-tint-purple-bg"), chip: v("--c-tint-purple-chip"), icon: v("--c-tint-purple-icon") },
      "tint-green": { bg: v("--c-tint-green-bg"), chip: v("--c-tint-green-chip"), icon: v("--c-tint-green-icon") },
      "tint-pink": { bg: v("--c-tint-pink-bg"), chip: v("--c-tint-pink-chip"), icon: v("--c-tint-pink-icon") },
      success: { bg: v("--c-success-bg"), text: v("--c-success-text"), dot: v("--c-success-dot") },
      warning: { bg: v("--c-warning-bg"), text: v("--c-warning-text"), dot: v("--c-warning-dot") },
      danger: { bg: v("--c-danger-bg"), text: v("--c-danger-text"), dot: v("--c-danger-dot"), solid: v("--c-danger-solid") },
      info: { bg: v("--c-info-bg"), text: v("--c-info-text"), dot: v("--c-info-dot") },
      accent: { bg: v("--c-accent-bg"), text: v("--c-accent-text"), dot: v("--c-accent-dot") },
      neutral: { bg: v("--c-neutral-bg"), text: v("--c-neutral-text"), dot: v("--c-neutral-dot") },

      // ---- FIXED BRAND COLOURS (same in light and dark). Only for navy bands, hero, portal cards, stats, footer ----
      navy: { 950: "#001B46", 900: "#01204E", 850: "#092D5F", 800: "#012F6D", 700: "#033B86", 600: "#07488C" },
      brand: { 700: "#0B5FD0", 600: "#0168B3", 500: "#037DFC" },
      cyan: { 300: "#11F6FB", 400: "#22D3EE" },
      ice: { 50: "#F4FAFF", 100: "#EAF4FE", 200: "#D6E8FA", 300: "#ABDEFB", 400: "#81B3EE" },
      "on-dark": "#BFD7F5",
    },
    extend: {
      fontFamily: {
        ui: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
        display: ['"Playfair Display"', "Georgia", '"Times New Roman"', "serif"],
      },
      fontSize: {
        display: ["clamp(2.25rem, 4vw + 1rem, 3.5rem)", { lineHeight: "1.15", fontWeight: "800" }],
        h1: ["2rem", { lineHeight: "1.15", fontWeight: "700" }],
        h2: ["1.5rem", { lineHeight: "1.15", fontWeight: "800" }],
        h3: ["1.125rem", { lineHeight: "1.15", fontWeight: "700" }],
        caption: ["0.75rem", { lineHeight: "1.4", fontWeight: "600" }],
      },
      borderRadius: { sm: "8px", md: "12px", lg: "16px", pill: "999px" },
      boxShadow: {
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
        glow: "0 0 0 6px rgba(129, 179, 238, 0.25)",
        focus: "0 0 0 3px rgba(3, 125, 252, 0.45)",
      },
      backgroundImage: {
        "portal-card": "linear-gradient(135deg, #033B86 0%, #0168B3 100%)",
        stats: "linear-gradient(90deg, #01204E 0%, #012A58 100%)",
        footer: "linear-gradient(180deg, #092D5F 0%, #01204E 100%)",
        hero: "linear-gradient(90deg, #001B46 0%, #001D47 45%, rgba(0, 29, 71, 0) 100%)",
      },
      // FIXED LAYOUT SIZES: identical in every module. Never write a pixel value for these in a page.
      width: { sidebar: "256px", "control-sm": "34px" },
      height: { topbar: "64px", "pub-topbar": "44px", navbar: "72px", footer: "48px", control: "44px", "control-sm": "34px" },
      minHeight: { control: "44px" },
      spacing: { sidebar: "256px", topbar: "64px", "pub-topbar": "44px", navbar: "72px", footer: "48px" },
      maxWidth: { container: "1200px", prose: "720px" },
      zIndex: { sidebar: "40", topbar: "30", overlay: "50", toast: "60" },
    },
  },
  plugins: [],
};
