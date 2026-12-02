import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, BookOpen, ExternalLink, LockKeyhole, MonitorCog, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createCanonicalLink, createPageMeta } from "@/lib/seo";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: createPageMeta(
      "Projects | Kyxgo Technology",
      "Meet Kyxgo Lite, Aadi Vault, and Kyxgo OS: resource-conscious tools for offline learning, private files, and older PCs.",
      "/projects",
    ),
    links: [createCanonicalLink("/projects")],
  }),
  component: Projects,
});

const projects = [
  {
    id: "kyxgo-lite",
    name: "Kyxgo Lite",
    version: "v1.0.0",
    kind: "Offline knowledge engine",
    description:
      "A fast, local-first study and code library. Search notes, source code, and PDFs without waiting on a network or a heavyweight service.",
    icon: BookOpen,
    specs: ["Under 60 MB RAM target", "SQLite FTS5 search", "PyPDF document indexing"],
    architecture: "The index and search stay on the device. Fast full-text retrieval keeps reference material close, even when Wi-Fi is not.",
    action: "Search GitHub",
    href: "https://github.com/search?q=Kyxgo+Lite&type=repositories",
  },
  {
    id: "aadi-vault",
    name: "Aadi Vault",
    version: "Store release",
    kind: "Offline file encryption",
    description:
      "A free, ad-free utility for encrypting files locally. Built for a straightforward, private workflow without an online account.",
    icon: ShieldCheck,
    specs: ["AES-256 encryption", "Works offline", "Published on Microsoft Store"],
    architecture: "Encryption and file handling happen on your device. Your files do not need to be uploaded to a Kyxgo server.",
    action: "Search Microsoft Store",
    href: "https://apps.microsoft.com/detail/xp99bwbbqm3q3t?hl=en-GB&gl=IN",
  },
  {
    id: "kyxgo-os",
    name: "Kyxgo OS",
    version: "In development",
    kind: "Lightweight PC environment",
    description:
      "A low-resource operating environment concept for extending the useful life of legacy Windows and PC hardware.",
    icon: MonitorCog,
    specs: ["Legacy hardware focus", "Lean system services", "Accessible by design"],
    architecture: "The project prioritizes low idle overhead, clear system controls, and a familiar path for older desktop and laptop hardware.",
    action: "Search GitHub",
    href: "https://github.com/search?q=Kyxgo+OS&type=repositories",
  },
];

function Projects() {
  return (
    <>
      <section className="page-intro page-width">
        <p className="eyebrow"><span className="signal-dot" /> Product portfolio</p>
        <h1>Tools that make<br /><span>everyday tech work harder.</span></h1>
        <p className="page-lede">
          Focused software for learning, privacy, and older hardware. Each project starts with a
          clear purpose and a small footprint.
        </p>
        <div className="intro-meta"><span>03 PROJECTS</span><span>OFFLINE-FIRST BY DEFAULT</span></div>
      </section>

      <section className="projects-list page-width" aria-label="Kyxgo projects">
        {projects.map((project, index) => {
          const Icon = project.icon;
          return (
            <article className="project-detail" id={project.id} key={project.id}>
              <div className="project-index">0{index + 1}</div>
              <div className="project-main">
                <div className="project-heading">
                  <span className="project-icon"><Icon aria-hidden="true" /></span>
                  <div>
                    <p className="eyebrow">{project.kind}</p>
                    <h2>{project.name}</h2>
                  </div>
                  <span className="version-badge">{project.version}</span>
                </div>
                <p className="project-description">{project.description}</p>
                <div className="project-specs" aria-label={`${project.name} system specifications`}>
                  {project.specs.map((spec) => <span className="spec-chip" key={spec}>{spec}</span>)}
                </div>
                <div className="architecture-note">
                  <LockKeyhole aria-hidden="true" />
                  <p><strong>Architecture</strong>{project.architecture}</p>
                </div>
                <div className="project-actions">
                  <Button asChild className="button-glow">
                    <a href={project.href} target="_blank" rel="noreferrer">
                      {project.action} <ExternalLink aria-hidden="true" />
                    </a>
                  </Button>
                  <a className="text-link project-contact" href="mailto:adityarai0133@gmail.com?subject=Kyxgo%20project%20enquiry">
                    Ask about this project <ArrowRight aria-hidden="true" />
                  </a>
                </div>
              </div>
              <div className="project-watermark" aria-hidden="true"><Icon /></div>
            </article>
          );
        })}
      </section>

      <section className="project-footer-band">
        <div className="page-width project-footer-inner">
          <div><p className="eyebrow">Have a use case in mind?</p><h2>Let’s build for the real world.</h2></div>
          <Button asChild variant="outline" className="button-glass">
            <a href="mailto:adityarai0133@gmail.com?subject=Kyxgo%20project%20enquiry">Talk to Kyxgo <ArrowRight aria-hidden="true" /></a>
          </Button>
        </div>
      </section>
    </>
  );
}