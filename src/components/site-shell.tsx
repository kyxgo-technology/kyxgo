import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Fingerprint, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import type { User } from "firebase/auth";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInWithFirebase, signOutFromFirebase, subscribeToFirebaseAuth } from "@/lib/firebase";
import { z } from "zod";

const navigation = [
  { label: "Home", to: "/" },
  { label: "Projects", to: "/projects" },
  { label: "About", to: "/about" },
  { label: "Services", to: "/services" },
  { label: "Contact", to: "/contact" },
  { label: "Sitemap", to: "/sitemap" },
] as const;

const signInSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

type SiteActions = { openPrivacy: () => void };
const SiteActionsContext = createContext<SiteActions>({ openPrivacy: () => undefined });

export function useSiteActions() {
  return useContext(SiteActionsContext);
}

export function SiteShell() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [signedInUser, setSignedInUser] = useState<User | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    if (!authOpen) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void subscribeToFirebaseAuth((user) => {
      if (active) setSignedInUser(user);
    }).then((stop) => {
      if (active) unsubscribe = stop;
      else stop();
    }).catch(() => {
      if (active) setAuthError("Sign-in is unavailable. Please try again later.");
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [authOpen]);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validated = signInSchema.safeParse({ email: authEmail, password: authPassword });
    if (!validated.success) {
      setAuthError("Enter a valid email address and password.");
      return;
    }
    setAuthBusy(true);
    setAuthError("");
    try {
      const user = await signInWithFirebase(validated.data.email, validated.data.password);
      setSignedInUser(user);
      setAuthPassword("");
    } catch {
      setAuthError("Sign-in did not work. Check your details and confirm email/password access is enabled.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthBusy(true);
    setAuthError("");
    try {
      await signOutFromFirebase();
      setSignedInUser(null);
    } catch {
      setAuthError("We could not sign you out. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  function openAuth() {
    setAuthError("");
    setAuthOpen(true);
  }

  const siteActions = { openPrivacy: () => setPrivacyOpen(true) };

  return (
    <SiteActionsContext.Provider value={siteActions}>
      <div className="site-shell">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <header className="site-header">
          <div className="site-header-inner page-width">
            <Link to="/" className="brand-lockup" aria-label="Kyxgo Technology home" onClick={() => setMobileMenuOpen(false)}>
              <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
              <span className="brand-name">Kyxgo <span>Technology</span></span>
            </Link>
            <nav className="desktop-navigation" aria-label="Main navigation">
              {navigation.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={pathname === item.to ? "nav-link nav-link-active" : "nav-link"}
                  aria-current={pathname === item.to ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="header-actions">
              <Button variant="outline" className="auth-trigger" onClick={openAuth}>
                <Fingerprint aria-hidden="true" /> {signedInUser ? "Dashboard" : "Sign In"}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="mobile-menu-toggle"
                aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((open) => !open)}
              >
                {mobileMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
              </Button>
            </div>
          </div>
          {mobileMenuOpen && (
            <nav className="mobile-navigation page-width" aria-label="Mobile navigation">
              {navigation.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={pathname === item.to ? "mobile-nav-link nav-link-active" : "mobile-nav-link"}
                  aria-current={pathname === item.to ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.label}<ArrowRight aria-hidden="true" />
                </Link>
              ))}
            </nav>
          )}
        </header>

        <main id="main-content" className="site-main"><Outlet /></main>

        <footer className="site-footer">
          <div className="page-width footer-main">
            <div className="footer-brand-column">
              <Link to="/" className="brand-lockup footer-brand" aria-label="Kyxgo Technology home">
                <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
                <span className="brand-name">Kyxgo <span>Technology</span></span>
              </Link>
              <p>Lightweight, offline-first software for the devices and people that deserve better.</p>
              <span className="footer-location">INDEPENDENT · INDIA</span>
            </div>
            <div className="footer-links-column">
              <h2>Explore</h2>
              <Link to="/projects">Projects</Link>
              <Link to="/about">About Kyxgo</Link>
              <Link to="/services">Services &amp; technology</Link>
              <Link to="/contact">Contact</Link>
            </div>
            <div className="footer-links-column">
              <h2>Resources</h2>
              <Link to="/sitemap">HTML sitemap</Link>
              <a href="/robots.txt">Robots instructions</a>
              <button type="button" onClick={() => setPrivacyOpen(true)}>Privacy policy</button>
              <a href="mailto:adityarai0133@gmail.com">Email Kyxgo</a>
            </div>
            <div className="footer-cta-column">
              <ShieldCheck aria-hidden="true" />
              <p>Technology should<br />respect your resources.</p>
              <Button asChild variant="link" className="footer-cta-link">
                <Link to="/projects">See what we build <ArrowRight aria-hidden="true" /></Link>
              </Button>
            </div>
          </div>
          <div className="page-width footer-bottom">
            <span>Copyright © 2026 Kyxgo Technology. All rights reserved.</span>
            <span className="footer-bottom-note">BUILT WITH CARE · MADE TO RUN LIGHT</span>
          </div>
        </footer>

        <Dialog open={privacyOpen} onOpenChange={setPrivacyOpen}>
          <DialogContent className="site-dialog">
            <DialogHeader>
              <p className="eyebrow">Kyxgo Technology</p>
              <DialogTitle>Privacy Policy</DialogTitle>
              <DialogDescription>Simple tools should collect as little as they need.</DialogDescription>
            </DialogHeader>
            <div className="privacy-copy">
              <p><strong>Contact form.</strong> The form validates your message in your browser and opens your email app. Kyxgo does not receive or store the form contents through this website.</p>
              <p><strong>Sign-in.</strong> The sign-in control uses Firebase Authentication when configured. Firebase may store session information to keep you signed in.</p>
              <p><strong>Analytics.</strong> Analytics is not started automatically. The website does not send analytics events by default.</p>
              <p><strong>Browser storage.</strong> A short-lived submission timestamp may be stored locally to enforce the contact form cooldown. Message text is not stored.</p>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">Close</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={authOpen} onOpenChange={setAuthOpen}>
          <DialogContent className="site-dialog auth-dialog">
            {signedInUser ? (
              <>
                <DialogHeader>
                  <p className="eyebrow">Kyxgo account</p>
                  <DialogTitle>Your dashboard access</DialogTitle>
                  <DialogDescription>Signed in as {signedInUser.email ?? "your account"}.</DialogDescription>
                </DialogHeader>
                {authError && <p className="auth-error" role="alert">{authError}</p>}
                <DialogFooter>
                  <Button variant="outline" onClick={() => void handleSignOut()} disabled={authBusy}>
                    <LogOut aria-hidden="true" /> {authBusy ? "Signing out…" : "Sign out"}
                  </Button>
                  <DialogClose asChild><Button>Done</Button></DialogClose>
                </DialogFooter>
              </>
            ) : (
              <>
                <DialogHeader>
                  <p className="eyebrow">Kyxgo account</p>
                  <DialogTitle>Sign in</DialogTitle>
                  <DialogDescription>Use your Kyxgo account email and password.</DialogDescription>
                </DialogHeader>
                <form className="auth-form" onSubmit={handleSignIn}>
                  <div className="form-field"><Label htmlFor="auth-email">Email</Label><Input id="auth-email" type="email" autoComplete="username" maxLength={254} value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} required /></div>
                  <div className="form-field"><Label htmlFor="auth-password">Password</Label><Input id="auth-password" type="password" autoComplete="current-password" maxLength={128} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} required /></div>
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  <Button type="submit" className="button-glow" disabled={authBusy}>
                    {authBusy ? "Signing in…" : "Sign in"} <ArrowRight aria-hidden="true" />
                  </Button>
                </form>
                <p className="auth-footnote">Firebase email/password access must be enabled for this project.</p>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </SiteActionsContext.Provider>
  );
}