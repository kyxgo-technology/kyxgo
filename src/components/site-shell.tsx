import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Fingerprint, LockKeyhole, LogOut, Menu, ShieldCheck, X } from "lucide-react";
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
import {
  createFirebaseAccount,
  sendFirebasePasswordReset,
  signInWithFirebase,
  signOutFromFirebase,
  subscribeToFirebaseAuth,
} from "@/lib/firebase";
import {
  AUTH_LIMITS,
  authEmailSchema,
  displayNameSchema,
  getFirebaseAuthErrorMessage,
  strongPasswordSchema,
} from "@/lib/auth-validation";

const navigation = [
  { label: "Home", to: "/" },
  { label: "Projects", to: "/projects" },
  { label: "About", to: "/about" },
  { label: "Services", to: "/services" },
  { label: "Contact", to: "/contact" },
  { label: "Sitemap", to: "/sitemap" },
] as const;

type AuthMode = "sign-in" | "sign-up" | "password-reset";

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
  const [authMode, setAuthMode] = useState<AuthMode>("sign-in");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authChecking, setAuthChecking] = useState(false);

  useEffect(() => {
    if (!authOpen) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    setAuthChecking(true);
    void subscribeToFirebaseAuth((user) => {
      if (active) {
        setSignedInUser(user);
        setAuthChecking(false);
      }
    }).then((stop) => {
      if (active) unsubscribe = stop;
      else stop();
    }).catch((error: unknown) => {
      if (active) {
        setAuthError(getFirebaseAuthErrorMessage(error, "sign-in"));
        setAuthChecking(false);
      }
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [authOpen]);

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validatedEmail = authEmailSchema.safeParse(authEmail);
    if (!validatedEmail.success) {
      setAuthError("Enter a valid email address and password.");
      return;
    }

    if (authMode !== "password-reset" && (!authPassword || authPassword.length > AUTH_LIMITS.password)) {
      setAuthError("Enter a password with no more than 128 characters.");
      return;
    }

    if (authMode === "sign-up") {
      const validatedName = displayNameSchema.safeParse(authName);
      if (!validatedName.success) {
        setAuthError(validatedName.error.issues[0]?.message ?? "Enter your name.");
        return;
      }
      const validatedPassword = strongPasswordSchema.safeParse(authPassword);
      if (!validatedPassword.success) {
        setAuthError(validatedPassword.error.issues[0]?.message ?? "Choose a stronger password.");
        return;
      }
      if (authPassword !== authConfirmPassword) {
        setAuthError("Those passwords don't match.");
        return;
      }
    }

    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");
    try {
      if (authMode === "sign-in") {
        const user = await signInWithFirebase(validatedEmail.data, authPassword);
        setSignedInUser(user);
        setAuthPassword("");
        setAuthConfirmPassword("");
      } else if (authMode === "sign-up") {
        const validatedName = displayNameSchema.parse(authName);
        const user = await createFirebaseAccount(validatedEmail.data, authPassword, validatedName);
        setSignedInUser(user);
        setAuthPassword("");
        setAuthConfirmPassword("");
      } else {
        await sendFirebasePasswordReset(validatedEmail.data);
        setAuthNotice("If an account exists for this email, a password reset link is on its way.");
      }
    } catch (error) {
      setAuthError(getFirebaseAuthErrorMessage(error, authMode));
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
    } catch (error) {
      setAuthError(getFirebaseAuthErrorMessage(error, "sign-out"));
    } finally {
      setAuthBusy(false);
    }
  }

  function openAuth() {
    setAuthError("");
    setAuthNotice("");
    if (!signedInUser) setAuthMode("sign-in");
    setAuthOpen(true);
  }

  function changeAuthMode(mode: AuthMode) {
    setAuthMode(mode);
    setAuthError("");
    setAuthNotice("");
    setAuthPassword("");
    setAuthConfirmPassword("");
  }

  function handleAuthOpenChange(open: boolean) {
    setAuthOpen(open);
    if (!open) {
      setAuthPassword("");
      setAuthConfirmPassword("");
    }
  }

  const siteActions = { openPrivacy: () => setPrivacyOpen(true) };

  return (
    <SiteActionsContext.Provider value={siteActions}>
      <div className="site-shell">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <header className="site-header">
          <div className="site-header-inner page-width">
            <Link to="/" className="brand-lockup" aria-label="Kyxgo Technology home" onClick={() => setMobileMenuOpen(false)}>
              <img className="brand-image" src="/logo.png" width="40" height="40" alt="" aria-hidden="true" />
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
                <img className="brand-image" src="/logo.png" width="40" height="40" alt="" aria-hidden="true" />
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

        <Dialog open={authOpen} onOpenChange={handleAuthOpenChange}>
          <DialogContent className="site-dialog auth-dialog">
            {authChecking && !signedInUser ? (
              <div className="auth-loading" role="status">Checking your Kyxgo account…</div>
            ) : signedInUser ? (
              <>
                <DialogHeader>
                  <p className="eyebrow">Kyxgo account</p>
                  <DialogTitle>Kyxgo Account Dashboard</DialogTitle>
                  <DialogDescription>Your account details and product shortcuts.</DialogDescription>
                </DialogHeader>
                <section className="account-dashboard" aria-label="Account overview">
                  <div className="account-identity">
                    <span className="account-avatar" aria-hidden="true"><Fingerprint /></span>
                    <div className="account-identity-copy">
                      <strong>{signedInUser.displayName?.trim() || "Kyxgo member"}</strong>
                      <span className="account-email">{signedInUser.email ?? "Email unavailable"}</span>
                    </div>
                    <span className={signedInUser.emailVerified ? "account-status account-status-verified" : "account-status"}>
                      <span className="account-status-dot" />
                      {signedInUser.emailVerified ? "Email verified" : "Account active"}
                    </span>
                  </div>
                  <div className="account-links-heading"><p className="eyebrow">Your Kyxgo products</p><span>QUICK LINKS</span></div>
                  <div className="account-quick-links">
                    <Link to="/projects" hash="kyxgo-lite" className="account-product-link" onClick={() => handleAuthOpenChange(false)}>
                      <BookOpen aria-hidden="true" />
                      <span><strong>Kyxgo Lite</strong><small>Offline study and code library</small></span>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                    <Link to="/projects" hash="aadi-vault" className="account-product-link" onClick={() => handleAuthOpenChange(false)}>
                      <LockKeyhole aria-hidden="true" />
                      <span><strong>Aadi Vault</strong><small>Offline file encryption utility</small></span>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                </section>
                {authError && <p className="auth-error" role="alert">{authError}</p>}
                {authNotice && <p className="auth-notice" role="status">{authNotice}</p>}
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
                  <DialogTitle>{authMode === "sign-up" ? "Create your account" : authMode === "password-reset" ? "Reset your password" : "Sign in"}</DialogTitle>
                  <DialogDescription>
                    {authMode === "sign-up"
                      ? "Create a Kyxgo account with your email and password."
                      : authMode === "password-reset"
                        ? "We’ll email you a secure link to choose a new password."
                        : "Use your Kyxgo account email and password."}
                  </DialogDescription>
                </DialogHeader>
                {authMode !== "password-reset" && (
                  <div className="auth-mode-switch" role="group" aria-label="Account action">
                    <Button type="button" variant="ghost" className={authMode === "sign-in" ? "auth-mode-option auth-mode-active" : "auth-mode-option"} aria-pressed={authMode === "sign-in"} onClick={() => changeAuthMode("sign-in")}>Sign In</Button>
                    <Button type="button" variant="ghost" className={authMode === "sign-up" ? "auth-mode-option auth-mode-active" : "auth-mode-option"} aria-pressed={authMode === "sign-up"} onClick={() => changeAuthMode("sign-up")}>Create Account</Button>
                  </div>
                )}
                <form className="auth-form" onSubmit={handleAuthSubmit} noValidate>
                  {authMode === "sign-up" && (
                    <div className="form-field">
                      <Label htmlFor="auth-name">Display name</Label>
                      <Input id="auth-name" type="text" autoComplete="name" maxLength={AUTH_LIMITS.displayName} value={authName} onChange={(event) => setAuthName(event.target.value)} required />
                    </div>
                  )}
                  <div className="form-field"><Label htmlFor="auth-email">Email</Label><Input id="auth-email" type="email" autoComplete="email" maxLength={AUTH_LIMITS.email} value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} required /></div>
                  {authMode !== "password-reset" && (
                    <div className="form-field">
                      <Label htmlFor="auth-password">Password</Label>
                      <Input id="auth-password" type="password" autoComplete={authMode === "sign-up" ? "new-password" : "current-password"} maxLength={AUTH_LIMITS.password} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} required />
                    </div>
                  )}
                  {authMode === "sign-up" && (
                    <div className="form-field">
                      <Label htmlFor="auth-confirm-password">Confirm password</Label>
                      <Input id="auth-confirm-password" type="password" autoComplete="new-password" maxLength={AUTH_LIMITS.password} value={authConfirmPassword} onChange={(event) => setAuthConfirmPassword(event.target.value)} required />
                      <span className="auth-footnote">Use 8+ characters with uppercase, lowercase, a number, and a symbol.</span>
                    </div>
                  )}
                  {authMode === "sign-in" && (
                    <Button type="button" variant="link" className="auth-inline-link" onClick={() => changeAuthMode("password-reset")}>Forgot password?</Button>
                  )}
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  {authNotice && <p className="auth-notice" role="status">{authNotice}</p>}
                  <Button type="submit" className="button-glow" disabled={authBusy}>
                    {authBusy
                      ? authMode === "sign-up" ? "Creating account…" : authMode === "password-reset" ? "Sending email…" : "Signing in…"
                      : authMode === "sign-up" ? "Create account" : authMode === "password-reset" ? "Send reset email" : "Sign in"}
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </form>
                {authMode === "password-reset" && (
                  <Button type="button" variant="link" className="auth-inline-link auth-back-link" onClick={() => changeAuthMode("sign-in")}>Back to sign in</Button>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </SiteActionsContext.Provider>
  );
}