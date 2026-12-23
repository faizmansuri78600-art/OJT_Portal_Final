
import { useMemo } from "react";
import { ExternalLink, Handshake, Building2 } from "lucide-react";

import useFetch from "../../hooks/useFetch.js";
import { listPublicPartners } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";
import {
  Card,
  Loader,
  ErrorState,
  EmptyState,
} from "../../components/common";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function PartnerCard({ partner }) {
  const website = partner.website?.trim();

  return (
    <Card className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-border bg-surface-subtle">
        {partner.logoUrl ? (
          <img
            src={assetUrl(partner.logoUrl)}
            alt={`${partner.name} logo`}
            className="h-full w-full object-contain p-3"
            loading="lazy"
          />
        ) : (
          <span className="text-2xl font-bold text-link" aria-hidden="true">
            {getInitials(partner.name)}
          </span>
        )}
      </div>

      <div className="min-w-0">
        <h2 className="m-0 break-words text-lg font-bold text-heading">
          {partner.name}
        </h2>
      </div>

      {website ? (
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-semibold text-link hover:underline"
          aria-label={`Visit ${partner.name} website (opens in a new tab)`}
        >
          Visit Website
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      ) : (
        <span className="text-sm text-muted">Industry Partner</span>
      )}
    </Card>
  );
}

export default function Partners() {
  const { data, loading, error, reload } = useFetch(listPublicPartners, []);

  const partners = useMemo(() => {
    if (Array.isArray(data)) return data;

    // Supports a paged response as well as a direct array.
    if (Array.isArray(data?.items)) return data.items;

    return [];
  }, [data]);

  return (
    <main className="min-h-screen bg-page">
      <section className="relative overflow-hidden bg-surface py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-tint-blue-chip text-tint-blue-icon">
            <Handshake size={30} aria-hidden="true" />
          </span>

          <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-link">
            Working Together
          </p>

          <h1 className="m-0 text-3xl font-extrabold tracking-tight text-heading sm:text-4xl lg:text-5xl">
            Our Industry Partners
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">
            We collaborate with industry partners to connect students with
            practical learning, professional exposure and real-world
            opportunities.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 sm:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="m-0 text-2xl font-bold text-heading">
              Partner Organisations
            </h2>
            <p className="mt-2 text-sm text-muted">
              Organisations supporting our on-the-job training initiative.
            </p>
          </div>

          {!loading && !error && partners.length > 0 && (
            <span className="rounded-full bg-tint-blue-chip px-4 py-2 text-sm font-semibold text-tint-blue-icon">
              {partners.length} {partners.length === 1 ? "Partner" : "Partners"}
            </span>
          )}
        </div>

        {loading ? (
          <Loader text="Loading industry partners..." />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : partners.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="Partners will be announced soon"
            text="Our industry partner information will appear here once it is published."
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {partners.map((partner) => (
              <PartnerCard
                key={partner._id || partner.id || partner.name}
                partner={partner}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
