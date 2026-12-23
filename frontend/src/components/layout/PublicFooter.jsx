
import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";
import { PATHS } from "../../routes/paths.js";

// lucide-react v1 removed brand icons, so these four are small inline SVGs with the same `size` prop.
const svg = (children) =>
  function BrandIcon({ size = 18, ...rest }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...rest}>{children}</svg>;
  };
const Facebook = svg(<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />);
const Instagram = svg(<><rect x="2" y="2" width="20" height="20" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></>);
const Linkedin = svg(<><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></>);
const Youtube = svg(<><path d="M2.5 17a24.1 24.1 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.1 24.1 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></>);

const SOCIAL = [
  { key: "facebook", label: "Facebook", symbol: "f" },
  { key: "instagram", label: "Instagram", symbol: "◎" },
  { key: "linkedin", label: "LinkedIn", symbol: "in" },
  { key: "youtube", label: "YouTube", symbol: "▶" },
];

const col = "m-0 flex list-none flex-col gap-2 p-0 text-sm";
const lnk = "text-on-dark no-underline hover:text-white hover:underline";

export default function PublicFooter({ site }) {
  const social = SOCIAL.filter((s) => site?.socialLinks?.[s.key]);

  return (
    <footer className="footer-band">
      <div className="container-page grid gap-8 py-8 sm:grid-cols-2 lg:grid-cols-4">

        <div>
          <Logo />
          <p className="mb-0 mt-3 text-sm">
            {site?.collegeName || "Abeda Inamdar Senior College"}
            <br />
            Department of BCA Science
          </p>

          {site?.footerText && (
            <p className="mb-0 mt-2 text-sm">{site.footerText}</p>
          )}
        </div>

        <div>
          <h4 className="mb-3 text-white">Quick Links</h4>
          <ul className={col}>
            <li><Link className={lnk} to={PATHS.PUBLIC.HOME}>Home</Link></li>
            <li><Link className={lnk} to={PATHS.PUBLIC.ABOUT}>About OJT</Link></li>
            <li><Link className={lnk} to={PATHS.PUBLIC.NEWS}>News and Events</Link></li>
            <li><Link className={lnk} to={PATHS.PUBLIC.CONTACT}>Contact</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-white">OJT Resources</h4>
          <ul className={col}>
            <li><Link className={lnk} to={PATHS.PUBLIC.FAQ}>FAQ</Link></li>
            <li><Link className={lnk} to={PATHS.PUBLIC.SUCCESS_STORIES}>Success Stories</Link></li>
            <li><Link className={lnk} to={PATHS.AUTH.LOGIN}>Login</Link></li>
            <li><Link className={lnk} to={PATHS.AUTH.REGISTER}>Register</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-white">Follow Us</h4>

          {social.length > 0 ? (
            <div className="flex gap-3">
              {social.map(({ key, label, symbol }) => (
                <a
                  key={key}
                  href={site.socialLinks[key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 hover:no-underline"
                >
                  <span className="text-lg font-bold" aria-hidden="true">
                    {symbol}
                  </span>
                </a>
              ))}
            </div>
          ) : (
            <p className="m-0 text-sm">
              Stay updated on the News page.
            </p>
          )}
        </div>

      </div>

      <div className="border-t border-white/10 py-3 text-center text-caption font-medium">
        &copy; {new Date().getFullYear()} AISC OJT Portal. All rights reserved.
      </div>
    </footer>
  );
}
