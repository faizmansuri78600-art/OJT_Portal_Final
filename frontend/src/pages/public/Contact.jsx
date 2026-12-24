
import { useState } from "react";
import {
  MapPin,
  Phone,
  Mail,
  Clock3,
  Send,
  MessageSquare,
  UserRound,
  ArrowUpRight,
} from "lucide-react";

import {
  Button,
  Card,
  Input,
  Textarea,
  Loader,
  ErrorState,
  Notice,
  PlainTextView,
} from "../../components/common";

import usePublicContent from "../../hooks/usePublicContent.js";

import {
  getPage,
  getSite,
  sendContactMessage,
} from "../../services/publicService.js";

import { assetUrl, getErrorMessage } from "../../services/api.js";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
  website: "",
};

export function validateContact(form) {
  const errors = {};

  const name = form.name.trim();
  const email = form.email.trim();
  const phone = form.phone.trim();
  const subject = form.subject.trim();
  const message = form.message.trim();

  if (name.length < 2 || name.length > 80) {
    errors.name = "Name must contain 2 to 80 characters.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (phone && !/^\d{7,15}$/.test(phone)) {
    errors.phone = "Phone must contain 7 to 15 digits.";
  }

  if (subject.length < 3 || subject.length > 120) {
    errors.subject = "Subject must contain 3 to 120 characters.";
  }

  if (message.length < 10 || message.length > 2000) {
    errors.message = "Message must contain 10 to 2000 characters.";
  }

  return errors;
}

function ContactHero({ section }) {
  const image = assetUrl(section?.imageUrl);

  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white">
      {image && (
        <div className="absolute inset-0 -z-10">
          <img
            src={image}
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/90 to-navy-950/25" />
        </div>
      )}

      {!image && (
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950 via-blue-950 to-blue-800" />
      )}

      <div className="container-page flex min-h-[220px] items-center py-10 sm:min-h-[250px]">
        <div className="max-w-2xl">
          <div className="mb-3 text-sm font-medium text-white/75">
            Home <span className="mx-2">›</span> Contact Us
          </div>

          <h1 className="mb-3 text-3xl font-extrabold text-white sm:text-4xl lg:text-5xl">
            {section?.title || "Contact Us"}
          </h1>

          <div className="max-w-xl text-base text-white/90 sm:text-lg">
            {section?.body ? (
              <PlainTextView
                text={section.body}
                className="[&_p]:text-white/90"
              />
            ) : (
              <p>
                Get in touch with the AISC OJT Portal team for your queries
                and support.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState("");

  const updateField = (field) => (event) => {
    setForm((previous) => ({
      ...previous,
      [field]: event.target.value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));

    setServerError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSuccess(false);
    setServerError("");

    const validationErrors = validateContact(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSending(true);

    try {
      await sendContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: form.subject.trim(),
        message: form.message.trim(),
        website: form.website,
      });

      setSuccess(true);
      setForm(EMPTY_FORM);
      setErrors({});
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <Card className="h-full">
      <div className="mb-5">
        <div className="mb-2 flex items-center gap-2">
          <MessageSquare size={21} className="text-link" />
          <h2 className="mb-0 text-2xl font-bold text-heading">
            Send Us a Message
          </h2>
        </div>

        <span className="title-underline" />

        <p className="mb-0 text-sm text-body sm:text-base">
          Have a question, suggestion or need support? Fill out the form
          below and we'll get back to you soon.
        </p>
      </div>

      {success && (
        <div className="mb-5">
          <Notice type="success">
            Thank you! Your message has been submitted successfully.
          </Notice>
        </div>
      )}

      {serverError && (
        <div className="mb-5">
          <Notice type="error">{serverError}</Notice>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <Input
          label="Full Name"
          placeholder="Enter your name"
          value={form.name}
          onChange={updateField("name")}
          error={errors.name}
          maxLength={80}
          required
          autoComplete="name"
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="Enter your email address"
          value={form.email}
          onChange={updateField("email")}
          error={errors.email}
          maxLength={120}
          required
          autoComplete="email"
        />

        <Input
          label="Phone Number"
          type="tel"
          placeholder="Enter your phone number (optional)"
          value={form.phone}
          onChange={updateField("phone")}
          error={errors.phone}
          maxLength={15}
          autoComplete="tel"
        />

        <Input
          label="Subject"
          placeholder="Enter message subject"
          value={form.subject}
          onChange={updateField("subject")}
          error={errors.subject}
          maxLength={120}
          required
        />

        <Textarea
          label="Message"
          placeholder="Type your message here..."
          value={form.message}
          onChange={updateField("message")}
          error={errors.message}
          rows={5}
          maxLength={2000}
          required
        />

        {/* Honeypot field: hidden from normal visitors. */}
        <div
          className="absolute -left-[10000px] h-px w-px overflow-hidden"
          aria-hidden="true"
        >
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={updateField("website")}
          />
        </div>

        <Button
          type="submit"
          loading={sending}
          disabled={sending}
          icon={Send}
          className="mt-2 w-full"
        >
          {sending ? "Sending Message..." : "Send Message"}
        </Button>
      </form>
    </Card>
  );
}

function ContactDetail({ icon: Icon, title, children }) {
  return (
    <div className="flex gap-3 rounded-lg border border-line bg-surface p-4 shadow-card">
      <div className="flex h-12 w-12 flex-none items-center justify-center rounded-lg bg-tint-blue-bg text-tint-blue-icon">
        <Icon size={23} />
      </div>

      <div className="min-w-0">
        <h3 className="mb-1 text-sm font-bold text-heading">
          {title}
        </h3>
        <div className="break-words text-sm text-body">
          {children}
        </div>
      </div>
    </div>
  );
}

function ContactInformation({ site, page }) {
  const officeHours = page?.sections?.find(
    (section) => section.key === "officeHours"
  );

  const address = site?.address;
  const phone = site?.phone;
  const email = site?.email;
  const mapUrl = site?.mapUrl;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="mb-2 text-2xl font-bold text-heading">
          Get in Touch
        </h2>

        <span className="title-underline" />

        <p className="mb-0 text-sm text-body sm:text-base">
          Reach out to us through the following contact details or visit
          the college campus.
        </p>
      </div>

      <div className="space-y-3">
        {address && (
          <ContactDetail icon={MapPin} title="College Address">
            {address}
          </ContactDetail>
        )}

        {phone && (
          <ContactDetail icon={Phone} title="Phone">
            <a href={`tel:${phone}`} className="font-medium">
              {phone}
            </a>
          </ContactDetail>
        )}

        {email && (
          <ContactDetail icon={Mail} title="Email">
            <a href={`mailto:${email}`} className="font-medium">
              {email}
            </a>
          </ContactDetail>
        )}

        {officeHours && (
          <ContactDetail icon={Clock3} title={officeHours.title || "Office Hours"}>
            <PlainTextView text={officeHours.body} />
          </ContactDetail>
        )}
      </div>

      {mapUrl && (
        <section>
          <h2 className="mb-2 text-2xl font-bold text-heading">
            Find Us on Map
          </h2>

          <span className="title-underline" />

          <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
            <div className="flex min-h-40 flex-col items-center justify-center gap-3 bg-section-head p-6 text-center">
              <MapPin size={38} className="text-link" />

              <p className="mb-0 font-semibold text-heading">
                {site?.collegeName || "College Location"}
              </p>

              {address && (
                <p className="mb-0 max-w-sm text-sm text-muted">
                  {address}
                </p>
              )}

              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                View on Google Maps
                <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
        </section>
      )}

      {!address && !phone && !email && !officeHours && (
        <Notice type="info">
          Contact information is currently unavailable.
        </Notice>
      )}
    </div>
  );
}

export default function Contact() {
  const {
    data: page,
    loading: pageLoading,
    error: pageError,
    reload: reloadPage,
  } = usePublicContent(() => getPage("contact"), []);

  const {
    data: site,
    loading: siteLoading,
    error: siteError,
    reload: reloadSite,
  } = usePublicContent(() => getSite(), []);

  const intro = page?.sections?.find(
    (section) => section.key === "intro"
  );

  return (
    <div className="pb-10">
      {pageLoading ? (
        <div className="container-page py-10">
          <Loader text="Loading contact information..." />
        </div>
      ) : pageError ? (
        <div className="container-page py-10">
          <ErrorState
            message={pageError}
            onRetry={reloadPage}
          />
        </div>
      ) : (
        <ContactHero section={intro} />
      )}

      <div className="container-page mt-7 grid items-start gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <ContactForm />

        <div>
          {siteLoading ? (
            <Loader text="Loading college details..." />
          ) : siteError ? (
            <ErrorState
              message={siteError}
              onRetry={reloadSite}
            />
          ) : (
            <ContactInformation site={site} page={page} />
          )}
        </div>
      </div>
    </div>
  );
}
