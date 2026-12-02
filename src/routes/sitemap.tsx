import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, FileCode2, FileText, LockKeyhole, ShieldCheck } from "lucide-react";

import { useSiteActions } from "@/components/site-shell";
import { createCanonicalLink, createPageMeta } from "@/lib/seo";

export const Route = createFileRoute("/sitemap")({
  head: () => ({
    meta: createPageMeta(
      "Sitemap | Kyxgo Technology",
      "Browse the Kyxgo Technology pages, products, privacy information, security practices, and public crawler files.",
      "/sitemap",
    ),
    links: [createCanonicalLink("/sitemap")],
  }),
  component: Sitemap,
});

function Sitemap() {
  const { openPrivacy } = useSiteActions();

  return (
    <>
      <section className="page-intro page-width sitemap-intro">
        <p className="eyebrow"><span className="signal-dot" /> Site index</p>
        <h1>Find your way<br /><span>around Kyxgo.</span></h1>
        <p className="page-lede">A structured guide to the pages, products, and policies on this website.</p>
        <div className="intro-meta"><span>HTML SITE MAP</span><span>UPDATED FOR 2026</span></div>
      </section>

      <section className="sitemap-content page-width">
        <div className="sitemap-groups">
          <section className="sitemap-group">
            <div className="sitemap-group-title"><h2>Main pages</h2></div>
            <ul>
              <li><Link to="/">Home <ArrowUpRight aria-hidden="true" /></Link></li>
              <li><Link to="/projects">Projects <ArrowUpRight aria-hidden="true" /></Link></li>
              <li><Link to="/about">About Kyxgo <ArrowUpRight aria-hidden="true" /></Link></li>
              <li><Link to="/services">Services &amp; technology <ArrowUpRight aria-hidden="true" /></Link></li>
              <li><Link to="/contact">Contact <ArrowUpRight aria-hidden="true" /></Link></li>
            </ul>
          </section>

          <section className="sitemap-group">
            <div className="sitemap-group-title"><FileCode2 aria-hidden="true" /><h2>Products</h2></div>
            <ul>
              <li><Link to="/projects" hash="kyxgo-lite">Kyxgo Lite <ArrowUpRight aria-hidden="true" /></Link></li>
              <li><Link to="/projects" hash="aadi-vault">Aadi Vault <ArrowUpRight aria-hidden="true" /></Link></li>
              <li><Link to="/projects" hash="kyxgo-os">Kyxgo OS <ArrowUpRight aria-hidden="true" /></Link></li>
            </ul>
          </section>

          <section className="sitemap-group">
            <div className="sitemap-group-title"><ShieldCheck aria-hidden="true" /><h2>Privacy &amp; security</h2></div>
            <ul>
              <li><button type="button" className="sitemap-action" onClick={openPrivacy}>Privacy Policy <ArrowUpRight aria-hidden="true" /></button></li>
              <li><Link to="/services" hash="security">Security practices <ArrowUpRight aria-hidden="true" /></Link></li>
              <li><Link to="/services">Technical architecture <ArrowUpRight aria-hidden="true" /></Link></li>
            </ul>
          </section>

          <section className="sitemap-group">
            <div className="sitemap-group-title"><FileText aria-hidden="true" /><h2>Crawler files</h2></div>
            <ul>
              <li><a href="/sitemap.xml" target="_blank" rel="noreferrer">XML sitemap <ArrowUpRight aria-hidden="true" /></a></li>
              <li><a href="/robots.txt" target="_blank" rel="noreferrer">Robots instructions <ArrowUpRight aria-hidden="true" /></a></li>
            </ul>
            <p className="sitemap-note">Live XML sitemap active at https://kyxgo.dpdns.org/sitemap.xml</p>
          </section>
        </div>
        <div className="sitemap-footer-note"><LockKeyhole aria-hidden="true" /><span>Privacy, clarity, and a lighter footprint guide every page.</span></div>
      </section>
    </>
  );
}
