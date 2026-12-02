import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, ExternalLink, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  canSubmitContact,
  CONTACT_COOLDOWN_MS,
  CONTACT_LIMITS,
  contactSchema,
  sanitizeContactText,
  type ContactFields,
} from "@/lib/contact-validation";
import { createCanonicalLink, createPageMeta } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: createPageMeta(
      "Contact | Kyxgo Technology",
      "Contact Kyxgo Technology about lightweight software, cybersecurity utilities, and accessible offline-first tools.",
      "/contact",
    ),
    links: [createCanonicalLink("/contact")],
  }),
  component: Contact,
});

const CONTACT_EMAIL = "adityarai0133@gmail.com";
const COOLDOWN_STORAGE_KEY = "kyxgo-contact-last-submission";

const emptyFields: ContactFields = { name: "", email: "", subject: "", message: "" };

const communitySearchLinks = [
  { name: "GitHub listings", href: "https://github.com/search?q=Kyxgo+Technology&type=repositories" },
  { name: "Devpost listings", href: "https://devpost.com/search?query=Kyxgo+Technology" },
  { name: "Aadi Vault · Microsoft Store", href: "https://apps.microsoft.com/detail/xp99bwbbqm3q3t?hl=en-GB&gl=IN" },
];

function Contact() {
  const [fields, setFields] = useState<ContactFields>(emptyFields);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactFields, string>>>({});
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [lastSubmittedAt, setLastSubmittedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(COOLDOWN_STORAGE_KEY));
      if (Number.isFinite(saved) && saved > 0) setLastSubmittedAt(saved);
    } catch {
      // The form still validates if browser storage is unavailable.
    }
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const waitSeconds = lastSubmittedAt === null
    ? 0
    : Math.max(0, Math.ceil((lastSubmittedAt + CONTACT_COOLDOWN_MS - now) / 1000));

  function updateField(key: keyof ContactFields, value: string) {
    setFields((current) => ({ ...current, [key]: sanitizeContactText(value, key === "message") }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setStatus(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = contactSchema.safeParse(fields);
    if (!parsed.success) {
      const nextErrors: Partial<Record<keyof ContactFields, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && key in emptyFields) {
          nextErrors[key as keyof ContactFields] ??= issue.message;
        }
      }
      setErrors(nextErrors);
      setStatus({ kind: "error", message: "Please check the highlighted fields." });
      return;
    }

    const submittedAt = Date.now();
    if (!canSubmitContact(lastSubmittedAt, submittedAt)) {
      setNow(submittedAt);
      setStatus({ kind: "error", message: "Please wait before sending another message." });
      return;
    }

    const messageBody = `Name: ${parsed.data.name}\nEmail: ${parsed.data.email}\n\n${parsed.data.message}`;
    try {
      window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(submittedAt));
    } catch {
      // Keep the cooldown active for this page session if browser storage is blocked.
    }
    setLastSubmittedAt(submittedAt);
    setNow(submittedAt);
    setFields(emptyFields);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(parsed.data.subject)}&body=${encodeURIComponent(messageBody)}`;
    setStatus({ kind: "success", message: "Your email app is opening with the message ready to send." });
  }

  return (
    <>
      <section className="page-intro page-width contact-intro">
        <p className="eyebrow"><span className="signal-dot" /> Get in touch</p>
        <h1>Good ideas start<br /><span>with a conversation.</span></h1>
        <p className="page-lede">Questions, project enquiries, or a thoughtful hello—send a note to Kyxgo Technology.</p>
        <div className="intro-meta"><span>RESPONSE BY EMAIL</span><span>INDIA · UTC +5:30</span></div>
      </section>

      <section className="contact-layout page-width">
        <div className="contact-form-column">
          <div className="contact-form-head">
            <div><p className="eyebrow">Send a message</p><h2>What can we help with?</h2></div>
            <span className="contact-form-index">01 / 04</span>
          </div>
          <form className="contact-form" onSubmit={handleSubmit} noValidate>
            <div className="form-two-column">
              <div className="form-field">
                <Label htmlFor="contact-name">Name</Label>
                <Input
                  id="contact-name"
                  name="name"
                  autoComplete="name"
                  maxLength={CONTACT_LIMITS.name}
                  value={fields.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "contact-name-error" : undefined}
                  required
                />
                {errors.name && <span className="field-error" id="contact-name-error">{errors.name}</span>}
                <span className="field-count">{fields.name.length} / {CONTACT_LIMITS.name}</span>
              </div>
              <div className="form-field">
                <Label htmlFor="contact-email">Email</Label>
                <Input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={CONTACT_LIMITS.email}
                  value={fields.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "contact-email-error" : undefined}
                  required
                />
                {errors.email && <span className="field-error" id="contact-email-error">{errors.email}</span>}
                <span className="field-count">{fields.email.length} / {CONTACT_LIMITS.email}</span>
              </div>
            </div>
            <div className="form-field">
              <Label htmlFor="contact-subject">Subject</Label>
              <Input
                id="contact-subject"
                name="subject"
                maxLength={CONTACT_LIMITS.subject}
                value={fields.subject}
                onChange={(event) => updateField("subject", event.target.value)}
                aria-invalid={Boolean(errors.subject)}
                aria-describedby={errors.subject ? "contact-subject-error" : undefined}
                required
              />
              {errors.subject && <span className="field-error" id="contact-subject-error">{errors.subject}</span>}
              <span className="field-count">{fields.subject.length} / {CONTACT_LIMITS.subject}</span>
            </div>
            <div className="form-field">
              <Label htmlFor="contact-message">Message</Label>
              <Textarea
                id="contact-message"
                name="message"
                maxLength={CONTACT_LIMITS.message}
                rows={7}
                value={fields.message}
                onChange={(event) => updateField("message", event.target.value)}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? "contact-message-error" : undefined}
                required
              />
              {errors.message && <span className="field-error" id="contact-message-error">{errors.message}</span>}
              <span className="field-count">{fields.message.length} / {CONTACT_LIMITS.message}</span>
            </div>
            {status && (
              <p className={`form-status form-status-${status.kind}`} role="status">
                {status.kind === "success" ? <CheckCircle2 aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
                {status.message}
              </p>
            )}
            <div className="form-submit-row">
              <Button type="submit" size="lg" className="button-glow" disabled={waitSeconds > 0}>
                {waitSeconds > 0 ? `Wait ${waitSeconds}s` : "Prepare email"} <ArrowRight aria-hidden="true" />
              </Button>
              <p><ShieldCheck aria-hidden="true" /> Your message opens in your email app; it is not stored on this site.</p>
            </div>
          </form>
        </div>

        <aside className="contact-aside">
          <div className="contact-email-block">
            <span className="contact-icon"><Mail aria-hidden="true" /></span>
            <p className="eyebrow">Direct email</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="contact-email">{CONTACT_EMAIL}<ArrowRight aria-hidden="true" /></a>
            <p>For project enquiries, product feedback, or support.</p>
          </div>
          <div className="contact-leadership">
            <p className="eyebrow">Leadership enquiries</p>
            <h3>Yash Kumar</h3>
            <p className="leadership-contact-role">Co-founder &amp; CTO</p>
            <p>Database management and Linux operations at Kyxgo Technology.</p>
            <a className="text-link" href="mailto:adityarai0133@gmail.com?subject=Leadership%20enquiry%20for%20Yash%20Kumar">
              Contact through Kyxgo <ArrowRight aria-hidden="true" />
            </a>
          </div>
          <div className="contact-channels">
            <p className="eyebrow">Find Kyxgo online</p>
            <p className="channel-caption">Search for public project listings on these platforms.</p>
            {communitySearchLinks.map((channel) => (
              <a className="channel-link" href={channel.href} key={channel.name} target="_blank" rel="noreferrer">
                <span>{channel.name}</span><ExternalLink aria-hidden="true" />
              </a>
            ))}
          </div>
          <div className="contact-availability"><span className="signal-dot" /><span>Independent · India · UTC +5:30</span></div>
        </aside>
      </section>
    </>
  );
}