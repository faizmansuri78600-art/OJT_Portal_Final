
import { ArrowLeft, Home } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PATHS } from "../../routes/paths.js";

function ForbiddenIllustration() {
  return (
    <svg
      viewBox="0 0 440 280"
      className="error-art"
      role="img"
      aria-label="Restricted access barricade illustration"
    >
      <circle cx="220" cy="137" r="125" fill="#e8f5ff" />

      {/* Clouds */}
      <path
        d="M45 105 Q50 85 72 91 Q83 65 111 80 Q130 81 135 105 Z"
        fill="#c9e5fa"
      />

      {/* Plants */}
      <path
        d="M55 240 Q35 190 18 193 Q29 222 55 240
           M55 240 Q42 175 65 174 Q73 211 55 240
           M385 240 Q400 184 422 185 Q415 220 385 240
           M385 240 Q376 177 351 177 Q350 214 385 240"
        fill="#9acdf4"
      />

      {/* Barrier legs */}
      <rect x="117" y="155" width="18" height="93" rx="5" fill="#0875e9" />
      <rect x="305" y="155" width="18" height="93" rx="5" fill="#0875e9" />
      <rect x="103" y="239" width="47" height="10" rx="3" fill="#0754c9" />
      <rect x="290" y="239" width="47" height="10" rx="3" fill="#0754c9" />

      {/* Barrier */}
      <defs>
        <clipPath id="barrierClip">
          <rect x="100" y="115" width="240" height="65" rx="7" />
        </clipPath>
      </defs>

      <rect x="100" y="115" width="240" height="65" rx="7" fill="#ffbd32" />

      <g clipPath="url(#barrierClip)">
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d={`M${75 + i * 48} 180 L${115 + i * 48} 115 L${145 + i * 48} 115 L${105 + i * 48} 180 Z`}
            fill="#092b70"
          />
        ))}
      </g>

      <rect x="100" y="115" width="240" height="65" rx="7"
        fill="none" stroke="#d99412" strokeWidth="2" />

      {/* No entry sign */}
      <circle cx="220" cy="77" r="49" fill="#ed4052" stroke="#fff" strokeWidth="5" />
      <rect x="190" y="71" width="60" height="12" rx="5" fill="#fff" />

      {/* Decorative sparks */}
      <path d="M355 27 L361 7 M374 39 L392 25 M378 58 L398 58"
        stroke="#092b70" strokeWidth="6" strokeLinecap="round" />

      <path d="M25 249 H415" stroke="#d7e8f6" strokeWidth="3" />
    </svg>
  );
}

function NotFoundIllustration() {
  return (
    <svg
      viewBox="0 0 440 280"
      className="error-art"
      role="img"
      aria-label="Page not found laptop illustration"
    >
      <circle cx="220" cy="137" r="125" fill="#e8f5ff" />

      {/* Plants */}
      <path
        d="M50 245 Q20 190 12 195 Q20 226 50 245
           M50 245 Q39 174 65 176 Q72 218 50 245
           M390 245 Q414 190 427 195 Q416 225 390 245
           M390 245 Q399 174 372 176 Q365 218 390 245"
        fill="#9acdf4"
      />

      {/* Laptop body */}
      <rect x="95" y="75" width="250" height="165" rx="17"
        fill="#082d80" />

      {/* Screen */}
      <rect x="103" y="82" width="234" height="145" rx="10"
        fill="#0875e9" />

      {/* Browser header */}
      <rect x="108" y="87" width="224" height="25" rx="5"
        fill="#0864d7" />

      <circle cx="125" cy="99" r="5" fill="#fff" />
      <circle cx="143" cy="99" r="5" fill="#fff" />
      <circle cx="161" cy="99" r="5" fill="#fff" />

      {/* Screen background */}
      <rect x="108" y="112" width="224" height="110" fill="#dff1ff" />

      {/* 404 */}
      <text
        x="220"
        y="184"
        textAnchor="middle"
        fontSize="55"
        fontWeight="800"
        fill="#092b80"
      >
        404
      </text>

      {/* Laptop base */}
      <path d="M95 228 H345 L370 245 Q371 253 355 253 H85 Q69 253 70 245 Z"
        fill="#0869dc" />
      <path d="M179 229 H261 L250 240 H190 Z" fill="#064eaa" />

      {/* Search glass */}
      <circle cx="327" cy="190" r="38" fill="#fff"
        stroke="#082d80" strokeWidth="9" />
      <path d="M354 217 L385 248"
        stroke="#082d80" strokeWidth="13" strokeLinecap="round" />
      <text x="327" y="204" textAnchor="middle"
        fontSize="38" fontWeight="800" fill="#0875e9">?</text>

      {/* Decorative sparks */}
      <path d="M355 27 L361 7 M374 39 L392 25 M378 58 L398 58"
        stroke="#092b70" strokeWidth="6" strokeLinecap="round" />

      <path d="M25 249 H415" stroke="#d7e8f6" strokeWidth="3" />
    </svg>
  );
}

export default function ErrorPage({
  code = "404",
  title = "Page Not Found",
  description = "Sorry, the page you're looking for doesn't exist or may have been moved.",
  type = "not-found",
}) {
  const navigate = useNavigate();
  const isForbidden = type === "forbidden";

  return (
    <main className={`error-page ${isForbidden ? "error-forbidden" : "error-not-found"}`}>

      <div className="error-wave error-wave-top" />
      <div className="error-wave error-wave-bottom" />

      <div className="error-card">

        <div className="error-illustration">
          {isForbidden ? (
            <ForbiddenIllustration />
          ) : (
            <NotFoundIllustration />
          )}
        </div>

        <h1 className="error-code">
          {code} – {title}
        </h1>

        <p className="error-description">
          {description}
        </p>

        <div className="error-actions">

          <Link
            to={PATHS.PUBLIC.HOME}
            className="error-home-btn"
          >
            <Home size={23} />
            Go to Home
          </Link>

          <button
            type="button"
            className="error-back-btn"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={23} />
            Go Back
          </button>

        </div>

      </div>
    </main>
  );
}
