import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Eye, Gauge, HeartHandshake, LockKeyhole, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createPageMeta } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: createPageMeta(
      "About | Kyxgo Technology",
      "The story and engineering principles behind Kyxgo Technology, founded by Aditya Rai in India.",
    ),
  }),
  component: About,
});

const principles = [
  { title: "Offline is a feature", description: "The essentials keep working without a stable connection.", icon: WifiOff },
  { title: "Privacy is the default", description: "Personal content stays local unless a feature truly needs otherwise.", icon: LockKeyhole },
  { title: "Measure what matters", description: "Treat memory, startup time, and storage as design constraints.", icon: Gauge },
  { title: "Make technology reachable", description: "Build tools that respect real budgets and existing hardware.", icon: HeartHandshake },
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

      <section className="founder-band">
        <div className="page-width founder-layout">
          <div className="founder-monogram" aria-label="Aditya Rai initials">AR<span>+</span></div>
          <div className="founder-content">
            <p className="eyebrow">Founder &amp; builder</p>
            <h2>Aditya Rai</h2>
            <p>
              A software developer and student innovator from India, focused on building practical
              tools that work well on everyday hardware and remain useful offline.
            </p>
            <a className="text-link" href="mailto:adityarai0133@gmail.com?subject=Hello%20Aditya">
              Get in touch <ArrowRight aria-hidden="true" />
            </a>
          </div>
          <div className="founder-caption"><Eye aria-hidden="true" /><span>BUILD WITH INTENTION</span></div>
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