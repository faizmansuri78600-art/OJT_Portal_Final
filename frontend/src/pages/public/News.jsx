
import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Newspaper, ArrowRight } from "lucide-react";

import useFetch from "../../hooks/useFetch.js";
import { listPublicNews } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";
import {
  Card,
  Loader,
  ErrorState,
  EmptyState,
  Pagination,
} from "../../components/common";

const CATEGORIES = [
  { label: "All", value: "" },
  { label: "News", value: "News" },
  { label: "Events", value: "Event" },
  { label: "Notices", value: "Notice" },
];

const PAGE_LIMIT = 9;

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function NewsCard({ item }) {
  const image = assetUrl(item.coverUrl);
  const date = item.category === "Event" && item.eventDate
    ? item.eventDate
    : item.publishedOn;

  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      <Link
        to={`/news/${item._id}`}
        className="group block"
        aria-label={`Read ${item.title}`}
      >
        <div className="aspect-[16/9] overflow-hidden bg-surface-subtle">
          {image ? (
            <img
              src={image}
              alt={item.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted">
              <Newspaper size={42} aria-hidden="true" />
            </div>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-tint-blue-chip px-3 py-1 text-xs font-bold text-tint-blue-icon">
            {item.category}
          </span>

          {date && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <CalendarDays size={14} aria-hidden="true" />
              {formatDate(date)}
            </span>
          )}
        </div>

        <Link
          to={`/news/${item._id}`}
          className="text-lg font-bold leading-snug text-heading no-underline hover:text-link"
        >
          {item.title}
        </Link>

        {item.summary && (
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted">
            {item.summary}
          </p>
        )}

        <div className="mt-auto pt-5">
          <Link
            to={`/news/${item._id}`}
            className="inline-flex items-center gap-2 text-sm font-bold text-link no-underline hover:underline"
          >
            Read More
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}

export default function News() {
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useFetch(
    () =>
      listPublicNews({
        ...(category ? { category } : {}),
        page,
        limit: PAGE_LIMIT,
      }),
    [category, page]
  );

  const items = Array.isArray(data?.items) ? data.items : [];
  const total = Number(data?.total || 0);

  const handleCategoryChange = (value) => {
    setCategory(value);
    setPage(1);
  };

  return (
    <main className="min-h-screen bg-page">
      <section className="bg-surface py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-tint-blue-chip text-tint-blue-icon">
            <Newspaper size={30} aria-hidden="true" />
          </span>

          <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-link">
            Stay Updated
          </p>

          <h1 className="m-0 text-3xl font-extrabold tracking-tight text-heading sm:text-4xl lg:text-5xl">
            News & Events
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">
            Get the latest updates, announcements and upcoming events from
            our OJT portal.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 sm:py-16">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="m-0 text-2xl font-bold text-heading">
              Latest Updates
            </h2>
            <p className="mt-2 text-sm text-muted">
              Browse the latest news, events and notices.
            </p>
          </div>

          <div className="flex flex-wrap gap-2" aria-label="Filter news by category">
            {CATEGORIES.map((item) => {
              const active = category === item.value;

              return (
                <button
                  key={item.value || "all"}
                  type="button"
                  onClick={() => handleCategoryChange(item.value)}
                  aria-pressed={active}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? "border-link bg-link text-white"
                      : "border-border bg-surface text-muted hover:border-link hover:text-link"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <Loader text="Loading news and events..." />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Newspaper}
            title="No updates available"
            text="There are no published updates in this category right now. Please check again later."
          />
        ) : (
          <>
            <p className="mb-5 text-sm text-muted">
              Showing {items.length} of {total} updates
            </p>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <NewsCard key={item._id} item={item} />
              ))}
            </div>

            <div className="mt-8">
              <Pagination
                page={data?.page || page}
                limit={data?.limit || PAGE_LIMIT}
                total={total}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </section>
    </main>
  );
}
