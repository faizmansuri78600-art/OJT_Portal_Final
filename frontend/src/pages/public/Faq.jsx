
import { useMemo, useState } from "react";
import {
  ChevronDown,
  HelpCircle,
  Search,
  MessageCircleQuestion,
} from "lucide-react";

import {
  Card,
  Loader,
  ErrorState,
  EmptyState,
  PlainTextView,
} from "../../components/common";

import useFetch from "../../hooks/useFetch.js";
import { listPublicFaqs } from "../../services/publicService.js";

// Single FAQ accordion item
function FaqItem({ faq, isOpen, onToggle }) {
  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-tint-blue-chip text-tint-blue-icon">
            <HelpCircle size={19} />
          </span>

          <div className="min-w-0">
            <span className="block text-base font-semibold leading-6 text-heading">
              {faq.question}
            </span>

            {faq.category && (
              <span className="mt-1 inline-block text-xs font-medium text-muted">
                {faq.category}
              </span>
            )}
          </div>
        </div>

        <ChevronDown
          size={21}
          className={`shrink-0 text-muted transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="ml-12 mt-4 border-t border-line pt-4">
          <PlainTextView
            text={faq.answer}
            className="text-sm leading-7 text-body"
          />
        </div>
      )}
    </Card>
  );
}

// Main FAQ page
export default function Faq() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [openFaq, setOpenFaq] = useState(null);

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(listPublicFaqs, []);

  const faqs = useMemo(() => {
    if (Array.isArray(data)) {
      return data;
    }

    return [];
  }, [data]);

  // Get categories from published FAQs
  const categories = useMemo(() => {
    const uniqueCategories = [
      ...new Set(
        faqs
          .map((faq) => faq.category)
          .filter(Boolean)
      ),
    ];

    return ["All", ...uniqueCategories];
  }, [faqs]);

  // Filter FAQs by category and search
  const filteredFaqs = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return faqs.filter((faq) => {
      const matchesCategory =
        activeCategory === "All" ||
        faq.category === activeCategory;

      const matchesSearch =
        !searchText ||
        faq.question?.toLowerCase().includes(searchText) ||
        faq.answer?.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [faqs, activeCategory, search]);

  function handleCategoryChange(category) {
    setActiveCategory(category);
    setOpenFaq(null);
  }

  function handleSearch(value) {
    setSearch(value);
    setOpenFaq(null);
  }

  if (loading) {
    return (
      <div className="container-page py-12">
        <Loader text="Loading frequently asked questions..." />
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
      {/* FAQ Hero */}
      <section className="border-b border-line bg-surface-alt">
        <div className="container-page py-12 text-center sm:py-16">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-tint-blue-chip text-tint-blue-icon">
            <MessageCircleQuestion size={30} />
          </div>

          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-link">
            Help & Support
          </p>

          <h1 className="text-3xl font-extrabold text-heading sm:text-4xl lg:text-5xl">
            Frequently Asked Questions
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted">
            Find answers to common questions about the OJT portal,
            student registration, applications and training process.
          </p>
        </div>
      </section>

      {/* FAQ Content */}
      <section className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-4xl">
          {/* Search */}
          <div className="relative mb-7">
            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search your question..."
              aria-label="Search frequently asked questions"
              className="field-control w-full pl-12"
            />
          </div>

          {/* Category filters */}
          <div className="mb-8 flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryChange(category)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  activeCategory === category
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-line bg-surface text-body hover:border-brand-500 hover:text-link"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* FAQ count */}
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-heading">
              Common Questions
            </h2>

            <span className="text-sm text-muted">
              {filteredFaqs.length}{" "}
              {filteredFaqs.length === 1 ? "question" : "questions"}
            </span>
          </div>

          {/* FAQ list */}
          {filteredFaqs.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="No questions found"
              text="Try another search term or select a different category."
            />
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq) => {
                const faqId = faq._id || faq.id;

                return (
                  <FaqItem
                    key={faqId}
                    faq={faq}
                    isOpen={openFaq === faqId}
                    onToggle={() =>
                      setOpenFaq(
                        openFaq === faqId ? null : faqId
                      )
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Help footer */}
      <section className="border-t border-line bg-surface-alt">
        <div className="container-page py-10 text-center sm:py-12">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-tint-blue-chip text-tint-blue-icon">
            <MessageCircleQuestion size={23} />
          </div>

          <h2 className="text-xl font-bold text-heading sm:text-2xl">
            Still have questions?
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-muted">
            If you cannot find the information you need, please
            contact the college support team for assistance.
          </p>

          <a
            href="/contact"
            className="btn btn-primary mt-5 inline-flex"
          >
            Contact Us
          </a>
        </div>
      </section>
    </main>
  );
}
