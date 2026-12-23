
import { useMemo } from "react";
import {
  Building2,
  GraduationCap,
  Quote,
  Users,
} from "lucide-react";

import {
  Card,
  Loader,
  ErrorState,
  EmptyState,
} from "../../components/common";

import PlainTextView from "../../components/common/PlainTextView.jsx";
import useFetch from "../../hooks/useFetch.js";

import { listPublicStories } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";

// Generate initials when student photo is not available.
function getInitials(name) {
  if (!name) return "ST";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

// Individual success story card.
function StoryCard({ story }) {
  const photo = assetUrl(story.photoUrl);

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-tint-blue-chip text-tint-blue-icon">
          <Quote size={23} />
        </div>

        <span className="rounded-full bg-surface-alt px-3 py-1 text-xs font-semibold text-muted">
          OJT Success Story
        </span>
      </div>

      <div className="mb-6 flex-1">
        <div className="mb-3 text-brand-500">
          <Quote size={25} />
        </div>

        <PlainTextView
          text={story.quote}
          className="text-base leading-7 text-body"
        />
      </div>

      <div className="mt-auto border-t border-line pt-5">
        <div className="mb-4 flex items-center gap-3">
          {photo ? (
            <img
              src={photo}
              alt={story.studentName || "Student"}
              loading="lazy"
              className="h-14 w-14 rounded-full border border-line object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-tint-blue-chip text-base font-bold text-tint-blue-icon">
              {getInitials(story.studentName)}
            </div>
          )}

          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-heading">
              {story.studentName}
            </h2>

            <p className="mt-1 text-sm text-muted">
              {story.department || "Student"}
              {story.batchYear ? ` · Batch ${story.batchYear}` : ""}
            </p>
          </div>
        </div>

        {story.companyName && (
          <div className="flex items-center gap-2 rounded-lg bg-surface-alt px-3 py-3 text-sm text-body">
            <Building2
              size={17}
              className="shrink-0 text-link"
            />

            <span className="min-w-0">
              <span className="text-muted">Placed / Trained at: </span>
              <span className="font-semibold text-heading">
                {story.companyName}
              </span>
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}

// Main public success stories page.
export default function SuccessStories() {
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(listPublicStories, []);

  const stories = useMemo(() => {
    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data?.items)) {
      return data.items;
    }

    return [];
  }, [data]);

  if (loading) {
    return (
      <div className="container-page py-12">
        <Loader text="Loading success stories..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-page py-12">
        <div className="mx-auto max-w-3xl">
          <ErrorState
            message={error}
            onRetry={reload}
          />
        </div>
      </div>
    );
  }

  return (
    <main>
      {/* Hero section */}
      <section className="border-b border-line bg-surface-alt">
        <div className="container-page py-12 text-center sm:py-16">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-tint-blue-chip text-tint-blue-icon">
            <GraduationCap size={30} />
          </div>

          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-link">
            Student Achievements
          </p>

          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight text-heading sm:text-4xl lg:text-5xl">
            Success Stories
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted sm:text-lg">
            Discover the experiences of our students and learn how
            their On-the-Job Training journey helped them grow
            professionally.
          </p>
        </div>
      </section>

      {/* Stories section */}
      <section className="container-page py-10 sm:py-14">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-heading sm:text-3xl">
              Our Student Experiences
            </h2>

            <p className="mt-2 text-sm text-muted">
              Real experiences shared by students.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm text-muted">
            <Users size={18} className="text-link" />
            <span>
              {stories.length} {stories.length === 1 ? "Story" : "Stories"}
            </span>
          </div>
        </div>

        {stories.length === 0 ? (
          <div className="py-8">
            <EmptyState
              title="No success stories available"
              message="Student success stories will appear here once they are published."
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {stories.map((story) => (
              <StoryCard
                key={story._id || story.id}
                story={story}
              />
            ))}
          </div>
        )}
      </section>

      {/* Bottom information section */}
      <section className="border-t border-line bg-surface-alt">
        <div className="container-page py-10 text-center sm:py-12">
          <h2 className="text-2xl font-bold text-heading">
            Every Journey Has a Story
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted sm:text-base">
            Practical training, industry exposure and professional
            guidance help students build confidence and prepare for
            their future careers.
          </p>
        </div>
      </section>
    </main>
  );
}
