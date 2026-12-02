import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Eye, Gauge, HeartHandshake, LockKeyhole, ShieldCheck, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createCanonicalLink, createPageMeta } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: createPageMeta(
      "About | Kyxgo Technology",
      "The story and engineering principles behind Kyxgo Technology, founded by Aditya Rai in India.",
      "/about",
    ),
    links: [createCanonicalLink("/about")],
  }),
  component: About,
});

const principles = [
  { title: "Offline is a feature", description: "The essentials keep working without a stable connection.", icon: WifiOff },
  { title: "Privacy is the default", description: "Personal content stays local unless a feature truly needs otherwise.", icon: LockKeyhole },
  { title: "Measure what matters", description: "Treat memory, startup time, and storage as design constraints.", icon: Gauge },
  { title: "Make technology reachable", description: "Build tools that respect real budgets and existing hardware.", icon: HeartHandshake },
];

const leaders = [
  {
    initials: "AR",
    name: "Aditya Rai",
    role: "Founder & CEO",
    focus: "Software developer and cybersecurity and low-resource systems architect.",
    icon: Eye,
  },
  {
    initials: "YK",
    name: "Yash Kumar",
    role: "Co-founder & CTO",
    focus: "Database manager and Linux operator at Kyxgo Technology.",
    icon: ShieldCheck,
  },
];

function About() {
  return (
    <>
      <section className="page-intro page-width">
        <p className="eyebrow"><span className="signal-dot" /> About Kyxgo</p>
        <h1>More access.<br /><span>Less overhead.</span></h1>
        <p className="page-lede">
          Kyxgo Technology is an independent initiative turning careful engineering into useful,
          lightweight software—especially for the people and devices often left out.
        </p>
        <div className="intro-meta"><span>FOUNDED BY ADITYA RAI</span><span>INDIA · INDEPENDENT</span></div>
      </section>

      <section className="story-section page-width">
        <div className="story-label"><span className="mono-label">THE IDEA</span><span className="story-rule" /></div>
        <div className="story-copy">
          <h2>Useful tools do not need to be heavy.</h2>
          <p>
            For students, creators, and everyday PC users, the best tool is often the one that
            opens quickly and quietly does its job. Kyxgo began with that simple idea: technology
            should fit the user’s resources—not ask the user to buy more.
          </p>
          <p>
            Founded by Aditya Rai, a software developer and student innovator from India, Kyxgo
            brings together offline study software, practical security utilities, and a long-term
            effort to make older Windows and PC hardware useful for longer.
          </p>
        </div>
      </section>

      <section className="leadership-section page-width" aria-labelledby="leadership-title">
        <div className="leadership-heading">
          <div><p className="eyebrow">The people behind Kyxgo</p><h2 id="leadership-title">Leadership, built around <span>useful work.</span></h2></div>
          <p>Two technical perspectives, one shared commitment to practical, resource-conscious software.</p>
        </div>
        <div className="leadership-grid">
          {leaders.map((leader) => {
            const Icon = leader.icon;
            return (
              <article className="leadership-card" key={leader.name}>
                <div className="leadership-card-top">
                  <span className="leadership-monogram" aria-hidden="true">{leader.initials}</span>
                  <span className="leadership-role"><Icon aria-hidden="true" />{leader.role}</span>
                </div>
                <h3>{leader.name}</h3>
                <p>{leader.focus}</p>
                <a className="text-link" href={`mailto:adityarai0133@gmail.com?subject=${encodeURIComponent(`Leadership enquiry for ${leader.name}`)}`}>
                  Contact Kyxgo <ArrowRight aria-hidden="true" />
                </a>
              </article>
            );
          })}
        </div>
      </section>

      <section className="content-section page-width">
        <div className="section-heading">
          <p className="eyebrow">Engineering principles</p>
          <h2>Small choices.<br /><span>Meaningful differences.</span></h2>
        </div>
        <div className="principles-grid">
          {principles.map((principle, index) => {
            const Icon = principle.icon;
            return (
              <article className="principle-card" key={principle.title}>
                <span className="principle-index">0{index + 1}</span>
                <Icon className="principle-card-icon" aria-hidden="true" />
                <h3>{principle.title}</h3>
                <p>{principle.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="roadmap-band">
        <div className="page-width roadmap-layout">
          <div><p className="eyebrow">What’s ahead</p><h2>A roadmap built<br /><span>one useful step at a time.</span></h2></div>
          <ol className="roadmap-list">
            <li><span>01</span><div><h3>Make offline knowledge easy to search</h3><p>Refine local indexing and document workflows.</p></div><span className="roadmap-state">IN PROGRESS</span></li>
            <li><span>02</span><div><h3>Keep private utilities accessible</h3><p>Improve clear, no-cost tools for everyday PC users.</p></div><span className="roadmap-state">ONGOING</span></li>
            <li><span>03</span><div><h3>Explore lighter computing environments</h3><p>Test practical paths for legacy hardware.</p></div><span className="roadmap-state">EXPLORING</span></li>
          </ol>
        </div>
      </section>

      <section className="closing-cta page-width">
        <div><p className="eyebrow">Build something useful</p><h2>Have an idea or<br /><span>a thoughtful question?</span></h2></div>
        <Button asChild size="lg" className="button-glow"><a href="mailto:adityarai0133@gmail.com">Contact Aditya <ArrowRight aria-hidden="true" /></a></Button>
      </section>
    </>
  );
}