
import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";
import { PATHS } from "../../routes/paths.js";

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
