import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Code2,
  LockKeyhole,
  ShieldCheck,
  WifiOff,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import workstationImage from "@/assets/kyxgo-workstation.jpg";
import { createCanonicalLink, createPageMeta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: createPageMeta(
      "Kyxgo Technology | Lightweight software, made for everyone",
      "Explore offline-first software, privacy-minded utilities, and accessible tools built for low-resource Windows systems.",
      "/",
    ),
    links: [createCanonicalLink("/")],
  }),
  component: Index,
});

const metrics = [
  { value: "< 60 MB", label: "Kyxgo Lite memory target", icon: Zap },
  { value: "100%", label: "Offline-first by design", icon: WifiOff },
  { value: "Firebase", label: "Cloud authentication ready", icon: LockKeyhole },
  { value: "GPL v3", label: "Open-source commitment", icon: Code2 },
];

const featuredProducts = [
  {
    name: "Kyxgo Lite",
    detail: "Your study notes, PDFs, and code knowledge—searchable without the network.",
    icon: BookOpen,
    tag: "Knowledge, offline",
    hash: "kyxgo-lite",
  },
  {
    name: "Aadi Vault",
    detail: "Private file encryption that works locally, without ads or a cloud account.",
    icon: ShieldCheck,
    tag: "Security utility",
    hash: "aadi-vault",
  },
  {
    name: "Kyxgo OS",
    detail: "A lean operating environment for machines that still have work to do.",
    icon: Code2,
    tag: "Legacy hardware",
    hash: "kyxgo-os",
  },
];

function Index() {
  return (
    <>
      <section className="home-hero">
        <img
          className="home-hero-image"
          src={workstationImage}
          width={1792}
          height={1024}
          alt="A laptop running an offline knowledge search beside a compact desktop computer"
          fetchPriority="high"
        />
        <div className="home-hero-grid" aria-hidden="true" />
        <div className="home-hero-content page-width">
          <p className="eyebrow"><span className="signal-dot" /> Independent software studio · India</p>
          <h1>
            Lightweight Tech.<br />
            <span>Zero Bloat.</span><br />
            Maximum Speed.
          </h1>
          <p className="home-hero-description">
            Useful software for real-world hardware. Kyxgo Technology builds offline-first tools
            that keep your work fast, private, and in your hands.
          </p>
          <div className="hero-actions">
            <Button asChild size="lg" className="button-glow">
              <Link to="/projects">Explore the projects <ArrowRight aria-hidden="true" /></Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="button-glass">
              <Link to="/about">Meet the founders</Link>
            </Button>
          </div>
          <div className="hero-proof">
            <span><span className="proof-marker" /> Built for the machines people already own</span>
            <span className="mono-label">EST. BY ADITYA RAI</span>
          </div>
        </div>
        <a className="hero-scroll" href="#signals" aria-label="Scroll to project facts">
          <ArrowDownRight aria-hidden="true" /> <span>Explore</span>
        </a>
      </section>

      <section className="metrics-band" id="signals" aria-label="Kyxgo Technology facts">
        <div className="metrics-grid page-width">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <div className="metric-item" key={metric.label}>
                <Icon className="metric-icon" aria-hidden="true" />
                <div>
                  <p className="metric-value">{metric.value}</p>
                  <p className="metric-label">{metric.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="content-section page-width">
        <div className="section-heading section-heading-row">
          <div>
            <p className="eyebrow">The work</p>
            <h2>Small footprint.<br /><span>Real capability.</span></h2>
          </div>
          <p className="section-intro">
            Practical tools with clear jobs to do—built to run comfortably on modest Windows PCs.
          </p>
        </div>
        <div className="product-grid">
          {featuredProducts.map((product, index) => {
            const Icon = product.icon;
            return (
              <article className={`feature-card feature-card-${index + 1}`} key={product.name}>
                <div className="feature-card-top">
                  <span className="feature-icon"><Icon aria-hidden="true" /></span>
                  <span className="mono-label">0{index + 1} / KYXGO</span>
                </div>
                <p className="feature-tag">{product.tag}</p>
                <h3>{product.name}</h3>
                <p className="feature-copy">{product.detail}</p>
                <Link to="/projects" hash={product.hash} className="text-link">
                  Explore {product.name} <ArrowRight aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <section className="philosophy-band">
        <div className="page-width philosophy-layout">
          <div className="philosophy-copy">
            <p className="eyebrow">How we build</p>
            <h2>Good software<br />should <span>get out of your way.</span></h2>
            <p>
              A slow connection, an older computer, or a tight budget should never be a barrier to
              useful technology. We start with the essentials and earn every feature.
            </p>
            <Button asChild variant="outline" className="button-glass">
              <Link to="/about">Our engineering principles <ArrowRight aria-hidden="true" /></Link>
            </Button>
          </div>
          <div className="principle-list">
            <article className="principle-row">
              <span className="principle-index">01</span>
              <div><h3>Works offline</h3><p>Your tools remain useful when the connection does not.</p></div>
              <WifiOff aria-hidden="true" />
            </article>
            <article className="principle-row">
              <span className="principle-index">02</span>
              <div><h3>Respects your privacy</h3><p>Keep personal work local, private, and under your control.</p></div>
              <LockKeyhole aria-hidden="true" />
            </article>
            <article className="principle-row">
              <span className="principle-index">03</span>
              <div><h3>Uses less</h3><p>Thoughtful engineering for the hardware you already own.</p></div>
              <Zap aria-hidden="true" />
            </article>
          </div>
        </div>
      </section>

      <section className="closing-cta page-width">
        <div>
          <p className="eyebrow">Built for what comes next</p>
          <h2>Make more of the<br /><span>computer you have.</span></h2>
        </div>
        <Button asChild size="lg" className="button-glow">
          <Link to="/contact">Start a conversation <ArrowRight aria-hidden="true" /></Link>
        </Button>
      </section>
    </>
  );
}