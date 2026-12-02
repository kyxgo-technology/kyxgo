import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Cloud,
  Code2,
  Cpu,
  Database,
  Fingerprint,
  Globe2,
  LockKeyhole,
  ShieldCheck,
  WifiOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { createCanonicalLink, createPageMeta } from "@/lib/seo";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: createPageMeta(
      "Services & Technology | Kyxgo Technology",
      "Explore Kyxgo’s Firebase-ready identity setup, edge-hosting approach, low-resource engineering, privacy practices, and security standards.",
      "/services",
    ),
    links: [createCanonicalLink("/services")],
  }),
  component: Services,
});

const services = [
  {
    title: "Low-resource optimization",
    detail: "Reduce startup work, memory use, and background overhead for real-world Windows machines.",
    icon: Cpu,
    index: "01",
  },
  {
    title: "Lightweight desktop utilities",
    detail: "Purpose-built Windows tools with offline workflows and a clear, focused interface.",
    icon: Code2,
    index: "02",
  },
  {
    title: "Privacy-minded software design",
    detail: "Keep data on-device where practical and make network access intentional and visible.",
    icon: Fingerprint,
    index: "03",
  },
  {
    title: "Cybersecurity hardening",
    detail: "Apply secure defaults, narrow access, input validation, and dependency review to software projects.",
    icon: ShieldCheck,
    index: "04",
  },
];

const architecture = [
  { label: "Client applications", detail: "Small, focused product experiences", icon: Code2 },
  { label: "Local-first data", detail: "SQLite search and on-device files", icon: Database },
  { label: "Identity when needed", detail: "Firebase Authentication readiness", icon: LockKeyhole },
  { label: "Global delivery target", detail: "Vercel / Cloudflare Pages ready", icon: Globe2 },
];

function Services() {
  return (
    <>
      <section className="page-intro page-width">
        <p className="eyebrow"><span className="signal-dot" /> Services &amp; technology</p>
        <h1>Engineered for<br /><span>real constraints.</span></h1>
        <p className="page-lede">
          A practical stack for useful, resource-conscious software—from local search to secure
          delivery paths built for global reach.
        </p>
        <div className="intro-meta"><span>LOCAL WHEN POSSIBLE</span><span>SECURE WHEN CONNECTED</span></div>
      </section>

      <section className="architecture-section page-width">
        <div className="section-heading section-heading-row">
          <div><p className="eyebrow">System architecture</p><h2>A clear path from<br /><span>device to delivery.</span></h2></div>
          <p className="section-intro">Use the network for what it does best. Keep the essential work close to the user.</p>
        </div>
        <div className="architecture-flow">
          {architecture.map((item, index) => {
            const Icon = item.icon;
            return (
              <div className="architecture-step" key={item.label}>
                <span className="architecture-number">0{index + 1}</span>
                <Icon aria-hidden="true" />
                <h3>{item.label}</h3>
                <p>{item.detail}</p>
                {index < architecture.length - 1 && <ArrowRight className="architecture-arrow" aria-hidden="true" />}
              </div>
            );
          })}
        </div>
      </section>

      <section className="cloud-band">
        <div className="page-width cloud-layout">
          <div className="cloud-copy">
            <p className="eyebrow">Cloud &amp; delivery</p>
            <h2>Connected by choice.<br /><span>Ready for the edge.</span></h2>
            <p>
              Firebase client configuration is in place for Authentication. Analytics can be
              initialized on demand and is not started automatically. The site is structured for
              deployment to Vercel or Cloudflare Pages; public DNS, hosting, and release settings
              still need to be configured before launch.
            </p>
            <div className="cloud-flags"><span><Cloud aria-hidden="true" /> Firebase-ready</span><span><Globe2 aria-hidden="true" /> Edge-hosting ready</span><span><WifiOff aria-hidden="true" /> Offline-first products</span></div>
          </div>
          <div className="architecture-console" aria-label="Kyxgo architecture overview">
            <div className="console-head"><span className="console-lights"><i /><i /><i /></span><span>KYXGO / SYSTEM MAP</span><span>01 — 04</span></div>
            <div className="console-body">
              <p><span>DEVICE</span><span>Local data &amp; files</span><span className="console-state">PRIVATE</span></p>
              <p><span>IDENTITY</span><span>Firebase Auth</span><span className="console-state">READY</span></p>
              <p><span>DELIVERY</span><span>Edge hosting target</span><span className="console-state">PREPARED</span></p>
              <div className="console-rule" />
              <p className="console-foot"><span>Telemetry</span><strong>Not initialized</strong></p>
            </div>
          </div>
        </div>
      </section>

      <section className="content-section page-width" id="security">
        <div className="section-heading section-heading-row">
          <div><p className="eyebrow">Security &amp; engineering</p><h2>Careful by<br /><span>default.</span></h2></div>
          <p className="section-intro">Security is built into the shape of the work, not added as a marketing label.</p>
        </div>
        <div className="services-grid">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <article className="service-card" key={service.title}>
                <span className="service-index">{service.index}</span>
                <Icon className="service-icon" aria-hidden="true" />
                <h3>{service.title}</h3>
                <p>{service.detail}</p>
              </article>
            );
          })}
        </div>
        <div className="security-note"><ShieldCheck aria-hidden="true" /><p><strong>Security approach</strong> Validate inputs, minimize permissions, encrypt sensitive local files, avoid unnecessary collection, and review dependencies as projects evolve.</p></div>
      </section>

      <section className="project-footer-band">
        <div className="page-width project-footer-inner">
          <div><p className="eyebrow">Need a lighter approach?</p><h2>Let’s talk about your software.</h2></div>
          <Button asChild variant="outline" className="button-glass"><a href="mailto:adityarai0133@gmail.com?subject=Kyxgo%20services%20enquiry">Discuss a project <ArrowRight aria-hidden="true" /></a></Button>
        </div>
      </section>
    </>
  );
}