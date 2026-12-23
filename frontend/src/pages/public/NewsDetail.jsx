
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  Newspaper,
} from "lucide-react";

import {
  Card,
  StatusBadge,
  Loader,
  ErrorState,
  PlainTextView,
} from "../../components/common";

import useFetch from "../../hooks/useFetch.js";
import { getPublicNews } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";

// Format date for display
function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

// News not found component
function NewsNotAvailable() {
  return (
    <div className="container-page py-12">
      <Card className="mx-auto max-w-2xl text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-tint-blue-chip text-tint-blue-icon">
          <Newspaper size={32} />
        </div>

        <h1 className="mb-2 text-2xl font-bold text-heading">
          This news item is not available
        </h1>

        <p className="mb-5 text-sm text-muted">
          This news may have been removed, archived or is no longer
          available for public viewing.
        </p>

        <Link to="/news" className="btn btn-primary">
          <ArrowLeft size={17} />
          Back to News
        </Link>
      </Card>
    </div>
  );
}

// News metadata
function NewsMetadata({ news }) {
  const publishedDate = formatDate(news.publishedOn);
  const eventDate = formatDate(news.eventDate);

  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted">
      {publishedDate && (
        <div className="flex items-center gap-2">
          <CalendarDays size={17} className="text-link" />
          <span>Published: {publishedDate}</span>
        </div>
      )}

      {news.category === "Event" && eventDate && (
        <div className="flex items-center gap-2">
          <Clock3 size={17} className="text-link" />
          <span>Event Date: {eventDate}</span>
        </div>
      )}
    </div>
  );
}

// News article
function NewsArticle({ news }) {
  const coverImage = assetUrl(news.coverUrl);

  return (
    <article className="container-page py-7 sm:py-10">
      <div className="mb-6">
        <Link
          to="/news"
          className="inline-flex items-center gap-2 text-sm font-semibold text-link transition hover:underline"
        >
          <ArrowLeft size={17} />
          Back to News & Events
        </Link>
      </div>

      <div className="mx-auto max-w-5xl">
        {coverImage && (
          <div className="mb-7 overflow-hidden rounded-xl border border-line bg-surface-alt">
            <img
              src={coverImage}
              alt={news.title || "News cover"}
              className="max-h-[520px] w-full object-cover"
            />
          </div>
        )}

        {news.category && (
          <div className="mb-4">
            <StatusBadge
              status={news.category}
              label={news.category}
            />
          </div>
        )}

        <h1 className="mb-4 text-3xl font-extrabold leading-tight text-heading sm:text-4xl lg:text-5xl">
          {news.title}
        </h1>

        <NewsMetadata news={news} />

        {news.summary && (
          <div className="mb-7 border-l-4 border-brand-500 bg-surface-alt px-4 py-4 text-base font-medium text-body sm:text-lg">
            <PlainTextView text={news.summary} />
          </div>
        )}

        <div className="border-t border-line pt-6">
          <h2 className="mb-5 text-xl font-bold text-heading sm:text-2xl">
            News Details
          </h2>

          {news.body ? (
            <PlainTextView
              text={news.body}
              className="news-article-content max-w-none text-base leading-8 text-body"
            />
          ) : (
            <p className="text-sm text-muted">
              No additional details are available for this news item.
            </p>
          )}
        </div>

        <div className="mt-10 border-t border-line pt-6">
          <Link to="/news" className="btn btn-secondary">
            <ArrowLeft size={17} />
            Back to All News
          </Link>
        </div>
      </div>
    </article>
  );
}

// Main News Detail Page
export default function NewsDetail() {
  const { id } = useParams();

  const {
    data: news,
    loading,
    error,
    errorStatus,
    reload,
  } = useFetch(
    () => getPublicNews(id),
    [id],
    { enabled: Boolean(id) }
  );

  // Actual HTTP 404 status
  const isNotFound = errorStatus === 404;

  if (loading) {
    return (
      <div className="container-page py-12">
        <Loader text="Loading news details..." />
      </div>
    );
  }

  if (error) {
    if (isNotFound) {
      return <NewsNotAvailable />;
    }

    return (
      <div className="container-page py-12">
        <div className="mx-auto max-w-3xl">
          <ErrorState
            message={error}
            onRetry={reload}
          />

          <div className="mt-5 text-center">
            <Link to="/news" className="btn btn-secondary">
              <ArrowLeft size={16} />
              Back to News
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!news) {
    return <NewsNotAvailable />;
  }

  return <NewsArticle news={news} />;
}
