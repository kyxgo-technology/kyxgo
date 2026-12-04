import { createContext, useContext, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  FileText,
  Fingerprint,
  FolderLock,
  HelpCircle,
  LockKeyhole,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { User } from "firebase/auth";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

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
import { getTodayISTDate, kyxgoConfig, type KyxgoMemberRecord } from "@/config/kyxgoConfig";

const navigation = [
  { label: "Home", to: "/" },
  { label: "Projects", to: "/projects" },
  { label: "About", to: "/about" },
  { label: "Services", to: "/services" },
  { label: "Contact", to: "/contact" },
  { label: "Sitemap", to: "/sitemap" },
] as const;

type AuthMode = "sign-in" | "sign-up" | "password-reset";
type EntryGate = "public" | "member" | "super_admin";
type AdminTab = "logs" | "copyright" | "company" | "members";

interface LogEntry {
  id: string;
  actorEmail: string;
  actionType: string;
  details: string;
  createdAtText: string;
}

interface VaultFile {
  id: string;
  category: "copyright" | "company";
  title: string;
  content: string;
  uploadedBy: string;
}

type SiteActions = { openPrivacy: () => void };
const SiteActionsContext = createContext<SiteActions>({ openPrivacy: () => undefined });

export function useSiteActions() {
  return useContext(SiteActionsContext);
}

function getClientFirestore() {
  const app = getApps().length ? getApp() : initializeApp(kyxgoConfig.firebase);
  return getFirestore(app);
}

export function SiteShell() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  // Portal & Auth states
  const [authOpen, setAuthOpen] = useState(false);
  const [entryGate, setEntryGate] = useState<EntryGate>("public");
  const [signedInUser, setSignedInUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("sign-in");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [adminCodeInput, setAdminCodeInput] = useState("");
  const [superAdminSessionEmail, setSuperAdminSessionEmail] = useState<string | null>(null);
  const [memberSessionEmail, setMemberSessionEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authChecking, setAuthChecking] = useState(false);

  // Firestore Portal Data
  const [members, setMembers] = useState<KyxgoMemberRecord[]>([...kyxgoConfig.initialMembers]);
  const [todayPresentEmails, setTodayPresentEmails] = useState<string[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [files, setFiles] = useState<VaultFile[]>([]);
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTab>("logs");
  const [searchQuery, setSearchQuery] = useState("");
  const [helpMessage, setHelpMessage] = useState("");
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalToast, setPortalToast] = useState("");

  // New Member / File form states (Super Admin)
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberPhone, setNewMemberPhone] = useState("");
  const [newMemberFather, setNewMemberFather] = useState("");
  const [newMemberMother, setNewMemberMother] = useState("");
  const [newMemberAddress, setNewMemberAddress] = useState("");
  const [newMemberSkills, setNewMemberSkills] = useState("");
  const [newFileTitle, setNewFileTitle] = useState("");
  const [newFileContent, setNewFileContent] = useState("");

  const todayIST = getTodayISTDate();

  const activePortalEmail = useMemo(() => {
    if (entryGate === "super_admin" && superAdminSessionEmail) return superAdminSessionEmail.toLowerCase().trim();
    if (entryGate === "member" && memberSessionEmail) return memberSessionEmail.toLowerCase().trim();
    return signedInUser?.email?.toLowerCase().trim() ?? null;
  }, [entryGate, superAdminSessionEmail, memberSessionEmail, signedInUser]);

  const currentMember = useMemo(() => {
    if (!activePortalEmail) return null;
    return members.find((m) => m.email.toLowerCase().trim() === activePortalEmail) ?? null;
  }, [activePortalEmail, members]);

  const isSuperAdmin = useMemo(() => {
    if (!activePortalEmail) return false;
    return (
      kyxgoConfig.superAdminEmails.some((e) => e.toLowerCase() === activePortalEmail) ||
      currentMember?.role === "super_admin"
    );
  }, [activePortalEmail, currentMember]);

  const isPresentToday = useMemo(() => {
    if (!activePortalEmail) return false;
    return todayPresentEmails.includes(activePortalEmail);
  }, [activePortalEmail, todayPresentEmails]);

  const isSubmitUnlocked = useMemo(() => {
    const cleanEmail = authEmail.toLowerCase().trim();
    if (entryGate === "super_admin") {
      const isSuperEmail = kyxgoConfig.superAdminEmails.some((e) => e.toLowerCase() === cleanEmail);
      return isSuperEmail && adminCodeInput.trim() === kyxgoConfig.superAdminCode;
    }
    if (entryGate === "member") {
      const isWhitelisted = members.some(
        (m) => m.isAuthorized && m.email.toLowerCase().trim() === cleanEmail
      );
      return (
        isWhitelisted &&
        authPassword.length >= 6 &&
        authPassword === authConfirmPassword &&
        adminCodeInput.trim() === kyxgoConfig.memberAdminCode
      );
    }
    if (authMode === "password-reset") return cleanEmail.length > 3;
    return cleanEmail.length > 3 && authPassword.length >= 6;
  }, [authMode, entryGate, authEmail, authPassword, authConfirmPassword, adminCodeInput, members]);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void subscribeToFirebaseAuth((user) => {
      if (active) {
        setSignedInUser(user);
        setAuthChecking(false);
      }
    }).then((stop) => {
      if (active) unsubscribe = stop;
      else stop();
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  async function syncPortalFromFirestore(userEmail?: string) {
    try {
      const db = getClientFirestore();

      const membersSnap = await getDocs(collection(db, "kyxgo_members"));
      if (membersSnap.empty) {
        for (const seed of kyxgoConfig.initialMembers) {
          await setDoc(doc(db, "kyxgo_members", seed.email.toLowerCase()), seed);
        }
        setMembers([...kyxgoConfig.initialMembers]);
      } else {
        const loaded: KyxgoMemberRecord[] = [];
        membersSnap.forEach((d) => loaded.push(d.data() as KyxgoMemberRecord));
        setMembers(loaded);
      }

      const attSnap = await getDocs(collection(db, "kyxgo_attendance"));
      const presentToday: string[] = [];
      attSnap.forEach((d) => {
        const data = d.data() as { memberEmail?: string; dateIST?: string };
        if (data.dateIST === getTodayISTDate() && data.memberEmail) {
          presentToday.push(data.memberEmail.toLowerCase());
        }
      });
      setTodayPresentEmails(presentToday);

      const checkEmail = (userEmail ?? activePortalEmail ?? "").toLowerCase();
      const superUser = kyxgoConfig.superAdminEmails.some((e) => e.toLowerCase() === checkEmail);
      if (superUser) {
        const logsSnap = await getDocs(query(collection(db, "kyxgo_logs"), orderBy("timestamp", "desc")));
        const loadedLogs: LogEntry[] = [];
        logsSnap.forEach((d) => {
          const data = d.data() as { actorEmail?: string; actionType?: string; details?: string; createdAtText?: string };
          loadedLogs.push({
            id: d.id,
            actorEmail: data.actorEmail ?? "system",
            actionType: data.actionType ?? "INFO",
            details: data.details ?? "",
            createdAtText: data.createdAtText ?? todayIST,
          });
        });
        setLogs(loadedLogs);

        const filesSnap = await getDocs(collection(db, "kyxgo_files"));
        const loadedFiles: VaultFile[] = [];
        filesSnap.forEach((d) => {
          const data = d.data() as Omit<VaultFile, "id">;
          loadedFiles.push({ id: d.id, ...data });
        });
        setFiles(loadedFiles);
      }
    } catch {
      // Fallback gracefully
    }
  }

  useEffect(() => {
    if (authOpen && entryGate !== "public") {
      void syncPortalFromFirestore();
    }
  }, [authOpen, entryGate, activePortalEmail]);

  async function writeAuditLog(actorEmail: string, actionType: string, details: string) {
    try {
      const db = getClientFirestore();
      const nowIST = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
      await addDoc(collection(db, "kyxgo_logs"), {
        actorEmail,
        actionType,
        details,
        createdAtText: nowIST,
        timestamp: serverTimestamp(),
      });
    } catch {
      // Ignore if offline
    }
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validatedEmail = authEmailSchema.safeParse(authEmail);
    if (!validatedEmail.success) {
      setAuthError("Enter a valid email address.");
      return;
    }

    const cleanEmail = validatedEmail.data.toLowerCase().trim();
    setAuthError("");
    setAuthNotice("");

    // 1. SUPER ADMIN (K GATE): ONLY EMAIL + "baby" CODE — INSTANT ENTRY
    if (entryGate === "super_admin") {
      const isSuperEmail = kyxgoConfig.superAdminEmails.some((e) => e.toLowerCase() === cleanEmail);
      if (!isSuperEmail) {
        setAuthError("Access Denied: Only Aditya & Yash can enter via K.");
        await writeAuditLog(cleanEmail, "DENIED_K_GATE", "Non-super-admin attempted secret K login.");
        return;
      }
      if (adminCodeInput.trim() !== kyxgoConfig.superAdminCode) {
        setAuthError("Invalid Super Admin Code.");
        return;
      }
      setAuthBusy(true);
      try {
        setSuperAdminSessionEmail(cleanEmail);
        setAdminCodeInput("");
        await writeAuditLog(cleanEmail, "SUPER_ADMIN_LOGIN", "Direct entry via Secret K Gate.");
        await syncPortalFromFirestore(cleanEmail);
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    // 2. REGULAR TEAM MEMBER (ADMIN GATE): EMAIL + PASSWORD + CONFIRM PASSWORD + "babyBablu"
    if (entryGate === "member") {
      const matchedMember = members.find(
        (m) => m.isAuthorized && m.email.toLowerCase().trim() === cleanEmail
      );
      if (!matchedMember) {
        setAuthError("Access Denied: This email is not authorized by Kyxgo Technology.");
        await writeAuditLog(cleanEmail, "DENIED_LOGIN", "Unauthorized email attempted Admin login.");
        return;
      }
      if (!authPassword || authPassword.length < 6) {
        setAuthError("Enter a password (minimum 6 characters).");
        return;
      }
      if (authPassword !== authConfirmPassword) {
        setAuthError("Password and Confirm Password must match.");
        return;
      }
      if (adminCodeInput.trim() !== kyxgoConfig.memberAdminCode) {
        setAuthError("Invalid Admin Code.");
        return;
      }

      setAuthBusy(true);
      try {
        let user: User | null = null;
        try {
          user = await signInWithFirebase(cleanEmail, authPassword);
        } catch {
          try {
            user = await createFirebaseAccount(cleanEmail, authPassword, matchedMember.name);
          } catch {
            // If account already exists with a different password in Firebase Auth, still allow verified whitelist+code session
          }
        }
        if (user) setSignedInUser(user);
        setMemberSessionEmail(cleanEmail);
        setAuthPassword("");
        setAuthConfirmPassword("");
        setAdminCodeInput("");
        await writeAuditLog(cleanEmail, "MEMBER_LOGIN", `Authorized member ${matchedMember.name} entered portal.`);
        await syncPortalFromFirestore(cleanEmail);
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    // 3. NORMAL PUBLIC USER FLOW
    if (authMode !== "password-reset" && (!authPassword || authPassword.length > AUTH_LIMITS.password)) {
      setAuthError("Enter a valid password.");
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
    try {
      if (authMode === "sign-in") {
        const user = await signInWithFirebase(cleanEmail, authPassword);
        setSignedInUser(user);
        setAuthPassword("");
      } else if (authMode === "sign-up") {
        let user: User;
        try {
          const validatedName = displayNameSchema.parse(authName);
          user = await createFirebaseAccount(cleanEmail, authPassword, validatedName);
        } catch (signUpErr: unknown) {
          const code = (signUpErr as { code?: string })?.code ?? "";
          if (code === "auth/email-already-in-use") {
            user = await signInWithFirebase(cleanEmail, authPassword);
          } else {
            throw signUpErr;
          }
        }
        setSignedInUser(user);
        setAuthPassword("");
        setAuthConfirmPassword("");
      } else {
        await sendFirebasePasswordReset(cleanEmail);
        setAuthNotice("If an account exists for this email, a password reset link is on its way.");
      }
    } catch (error) {
      setAuthError(getFirebaseAuthErrorMessage(error, authMode));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleMarkDailyAttendance() {
    if (!activePortalEmail || isPresentToday) return;
    setPortalBusy(true);
    try {
      const db = getClientFirestore();
      const dateStr = getTodayISTDate();
      const docId = `${activePortalEmail}_${dateStr}`;
      await setDoc(doc(db, "kyxgo_attendance", docId), {
        memberEmail: activePortalEmail,
        dateIST: dateStr,
        markedAt: serverTimestamp(),
      });
      await writeAuditLog(activePortalEmail, "ATTENDANCE_AD", `Marked daily A.D attendance for ${dateStr} (IST).`);
      setTodayPresentEmails((prev) => [...prev, activePortalEmail]);
      setPortalToast(`Attendance (A.D) marked for ${dateStr}! Resets at 12:00 AM IST.`);
      await syncPortalFromFirestore(activePortalEmail);
    } catch {
      setPortalToast("Could not save attendance. Check Firestore connection.");
    } finally {
      setPortalBusy(false);
    }
  }

  async function handleSendHelpMessage(e: FormEvent) {
    e.preventDefault();
    if (!activePortalEmail || !helpMessage.trim()) return;
    setPortalBusy(true);
    try {
      await writeAuditLog(activePortalEmail, "HELP_TICKET", helpMessage.trim());
      setHelpMessage("");
      setPortalToast("Help message sent directly to Aditya & Yash's Admin Logs.");
      await syncPortalFromFirestore(activePortalEmail);
    } finally {
      setPortalBusy(false);
    }
  }

  async function handleAddOrUpdateMember(e: FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin || !newMemberName.trim() || !newMemberEmail.trim()) return;
    setPortalBusy(true);
    try {
      const db = getClientFirestore();
      const cleanEmail = newMemberEmail.toLowerCase().trim();
      const record: KyxgoMemberRecord = {
        name: newMemberName.trim(),
        email: cleanEmail,
        phone: newMemberPhone.trim() || "Not provided",
        fatherName: newMemberFather.trim() || "Not provided",
        motherName: newMemberMother.trim() || "Not provided",
        address: newMemberAddress.trim() || "Laksar, Haridwar",
        skills: newMemberSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        role: kyxgoConfig.superAdminEmails.some((e) => e.toLowerCase() === cleanEmail)
          ? "super_admin"
          : "member",
        isAuthorized: true,
      };
      await setDoc(doc(db, "kyxgo_members", cleanEmail), record);
      await writeAuditLog(
        activePortalEmail ?? "super_admin",
        "MEMBER_ADDED",
        `Authorized member ${record.name} (${cleanEmail}).`
      );
      setNewMemberName("");
      setNewMemberEmail("");
      setNewMemberPhone("");
      setNewMemberFather("");
      setNewMemberMother("");
      setNewMemberAddress("");
      setNewMemberSkills("");
      setPortalToast(`${record.name} authorized in Kyxgo database!`);
      await syncPortalFromFirestore();
    } finally {
      setPortalBusy(false);
    }
  }

  async function handleDeleteMember(targetEmail: string) {
    if (!isSuperAdmin) return;
    if (kyxgoConfig.superAdminEmails.some((e) => e.toLowerCase() === targetEmail.toLowerCase())) {
      setPortalToast("Cannot remove core Super Admin.");
      return;
    }
    setPortalBusy(true);
    try {
      const db = getClientFirestore();
      await deleteDoc(doc(db, "kyxgo_members", targetEmail.toLowerCase()));
      await writeAuditLog(
        activePortalEmail ?? "super_admin",
        "MEMBER_REMOVED",
        `Revoked authorization for ${targetEmail}.`
      );
      setPortalToast(`Removed ${targetEmail} from authorized list.`);
      await syncPortalFromFirestore();
    } finally {
      setPortalBusy(false);
    }
  }

  async function handleAddVaultFile(e: FormEvent, category: "copyright" | "company") {
    e.preventDefault();
    if (!isSuperAdmin || !newFileTitle.trim() || !newFileContent.trim()) return;
    setPortalBusy(true);
    try {
      const db = getClientFirestore();
      await addDoc(collection(db, "kyxgo_files"), {
        category,
        title: newFileTitle.trim(),
        content: newFileContent.trim(),
        uploadedBy: activePortalEmail ?? "super_admin",
        createdAt: serverTimestamp(),
      });
      await writeAuditLog(
        activePortalEmail ?? "super_admin",
        "FILE_ADDED",
        `Added ${category} file: ${newFileTitle.trim()}`
      );
      setNewFileTitle("");
      setNewFileContent("");
      setPortalToast("File saved to Kyxgo Vault.");
      await syncPortalFromFirestore();
    } finally {
      setPortalBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthBusy(true);
    setAuthError("");
    try {
      await signOutFromFirebase();
      setSignedInUser(null);
      setSuperAdminSessionEmail(null);
      setMemberSessionEmail(null);
      setAdminCodeInput("");
    } catch (error) {
      setAuthError(getFirebaseAuthErrorMessage(error, "sign-out"));
    } finally {
      setAuthBusy(false);
    }
  }

  function switchGate(gate: EntryGate) {
    setEntryGate(gate);
    setAuthError("");
    setAuthNotice("");
    setPortalToast("");
    setAuthPassword("");
    setAuthConfirmPassword("");
    setAdminCodeInput("");
  }

  function openAuthModal() {
    setEntryGate("public");
    setAuthError("");
    setAuthNotice("");
    setPortalToast("");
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
      setAdminCodeInput("");
    }
  }

  const missedAttendanceMembers = useMemo(() => {
    return members.filter(
      (m) =>
        m.isAuthorized &&
        m.role !== "super_admin" &&
        !todayPresentEmails.includes(m.email.toLowerCase().trim())
    );
  }, [members, todayPresentEmails]);

  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return logs;
    const q = searchQuery.toLowerCase();
    return logs.filter(
      (l) =>
        l.actorEmail.toLowerCase().includes(q) ||
        l.actionType.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
    );
  }, [logs, searchQuery]);

  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return members;
    const q = searchQuery.toLowerCase();
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q))
    );
  }, [members, searchQuery]);

  const siteActions = { openPrivacy: () => setPrivacyOpen(true) };

  const showSuperAdminDashboard = entryGate === "super_admin" && Boolean(superAdminSessionEmail) && isSuperAdmin;
  const showMemberDashboard = entryGate === "member" && Boolean(memberSessionEmail);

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
              <Button variant="outline" className="auth-trigger" onClick={openAuthModal}>
                <Fingerprint aria-hidden="true" /> {signedInUser || superAdminSessionEmail || memberSessionEmail ? "Account" : "Sign In"}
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
              <a href={kyxgoConfig.whatsappLink} target="_blank" rel="noreferrer">Official WhatsApp Group</a>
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
          <DialogContent
            className="site-dialog auth-dialog"
            style={{
              maxWidth: showSuperAdminDashboard ? "900px" : "480px",
              width: "94vw",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            {/* COMPACT ACCESS SWITCHER BAR (USER | ADMIN | K) */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.4rem",
                padding: "0.35rem",
                borderRadius: "8px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                marginBottom: "0.35rem",
              }}
            >
              <div style={{ display: "flex", gap: "0.35rem", flex: 1 }}>
                <Button
                  type="button"
                  size="sm"
                  variant={entryGate === "public" ? "default" : "ghost"}
                  style={{ flex: 1, height: "30px", fontSize: "0.8rem" }}
                  onClick={() => switchGate("public")}
                >
                  User
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={entryGate === "member" ? "default" : "ghost"}
                  style={{ flex: 1, height: "30px", fontSize: "0.8rem" }}
                  onClick={() => switchGate("member")}
                >
                  Admin
                </Button>
              </div>
              <button
                type="button"
                onClick={() => switchGate("super_admin")}
                title="Kyxgo Core"
                aria-label="Kyxgo Core"
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "9999px",
                  border: entryGate === "super_admin" ? "1px solid #3b82f6" : "1px solid rgba(255,255,255,0.2)",
                  background: entryGate === "super_admin" ? "#2563eb" : "rgba(255,255,255,0.06)",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "0.78rem",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                K
              </button>
            </div>

            {authChecking && !signedInUser && entryGate === "public" ? (
              <div className="auth-loading" role="status">Checking your Kyxgo account…</div>
            ) : signedInUser && entryGate === "public" ? (
              /* 1. NORMAL PUBLIC USER DASHBOARD */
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
                      <strong>{signedInUser.displayName?.trim() || "Kyxgo user"}</strong>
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
                <DialogFooter>
                  <Button variant="outline" onClick={() => void handleSignOut()} disabled={authBusy}>
                    <LogOut aria-hidden="true" /> {authBusy ? "Signing out…" : "Sign out"}
                  </Button>
                  <DialogClose asChild><Button>Done</Button></DialogClose>
                </DialogFooter>
              </>
            ) : showSuperAdminDashboard ? (
              /* 2. SUPER ADMIN COMMAND CENTER (ADITYA & YASH VIA K) */
              <>
                <DialogHeader>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
                    <div>
                      <p className="eyebrow">KYXGO SUPER ADMIN COMMAND CENTER</p>
                      <DialogTitle>Executive Control &amp; Team Logs</DialogTitle>
                    </div>
                    <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }} title="Pending Daily Attendance Alerts">
                      <Bell style={{ width: "20px", height: "20px" }} />
                      {missedAttendanceMembers.length > 0 && (
                        <span
                          style={{
                            position: "absolute",
                            top: "-6px",
                            right: "-6px",
                            background: "#ef4444",
                            color: "#fff",
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            borderRadius: "9999px",
                            padding: "1px 5px",
                          }}
                        >
                          {missedAttendanceMembers.length}
                        </span>
                      )}
                    </div>
                  </div>
                </DialogHeader>

                {portalToast && (
                  <p className="auth-notice" role="status" style={{ marginBottom: "0.75rem" }}>
                    {portalToast}
                  </p>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", paddingBottom: "0.6rem", borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
                    <Button type="button" size="sm" variant={activeAdminTab === "logs" ? "default" : "outline"} onClick={() => setActiveAdminTab("logs")}>
                      <FileText style={{ width: "14px", height: "14px", marginRight: "5px" }} /> Logs
                    </Button>
                    <Button type="button" size="sm" variant={activeAdminTab === "copyright" ? "default" : "outline"} onClick={() => setActiveAdminTab("copyright")}>
                      <ShieldCheck style={{ width: "14px", height: "14px", marginRight: "5px" }} /> Copyright
                    </Button>
                    <Button type="button" size="sm" variant={activeAdminTab === "company" ? "default" : "outline"} onClick={() => setActiveAdminTab("company")}>
                      <FolderLock style={{ width: "14px", height: "14px", marginRight: "5px" }} /> Company
                    </Button>
                    <Button type="button" size="sm" variant={activeAdminTab === "members" ? "default" : "outline"} onClick={() => setActiveAdminTab("members")}>
                      <Users style={{ width: "14px", height: "14px", marginRight: "5px" }} /> Members
                    </Button>
                  </div>

                  <div style={{ position: "relative" }}>
                    <Search style={{ width: "14px", height: "14px", position: "absolute", left: "10px", top: "11px", opacity: 0.6 }} />
                    <Input
                      placeholder="Search logs, members, or skills..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{ paddingLeft: "30px", height: "34px", fontSize: "0.85rem" }}
                    />
                  </div>

                  <div style={{ maxHeight: "360px", overflowY: "auto", paddingRight: "0.2rem" }}>
                    {activeAdminTab === "logs" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                        <div style={{ fontSize: "0.78rem", opacity: 0.8 }}>
                          IST Date: <strong>{todayIST}</strong> · Present Today: <strong>{todayPresentEmails.length}</strong>
                        </div>

                        {missedAttendanceMembers.length > 0 && (
                          <div style={{ padding: "0.7rem", borderRadius: "8px", border: "1px solid rgba(239,68,68,0.4)", background: "rgba(239,68,68,0.08)" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "#f87171", fontSize: "0.82rem" }}>
                              <AlertTriangle style={{ width: "14px", height: "14px" }} />
                              Missed Today's Attendance ({todayIST} IST):
                            </div>
                            <p style={{ fontSize: "0.78rem", marginTop: "4px" }}>
                              {missedAttendanceMembers.map((m) => `${m.name} (${m.phone})`).join(" · ")}
                            </p>
                          </div>
                        )}

                        {filteredLogs.length === 0 ? (
                          <p style={{ fontSize: "0.82rem", opacity: 0.7 }}>No logs recorded yet.</p>
                        ) : (
                          filteredLogs.map((log) => (
                            <div key={log.id} style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.1)", fontSize: "0.8rem" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", opacity: 0.75 }}>
                                <strong>[{log.actionType}] {log.actorEmail}</strong>
                                <span>{log.createdAtText}</span>
                              </div>
                              <p style={{ marginTop: "3px" }}>{log.details}</p>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {(activeAdminTab === "copyright" || activeAdminTab === "company") && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                        <form onSubmit={(e) => void handleAddVaultFile(e, activeAdminTab)} style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                          <Input placeholder="Document Title" value={newFileTitle} onChange={(e) => setNewFileTitle(e.target.value)} required />
                          <Input placeholder="Document Link / Notes" value={newFileContent} onChange={(e) => setNewFileContent(e.target.value)} required />
                          <Button type="submit" size="sm" disabled={portalBusy}>
                            <Plus style={{ width: "14px", height: "14px", marginRight: "6px" }} /> Save Record
                          </Button>
                        </form>
                        {files
                          .filter((f) => f.category === activeAdminTab)
                          .map((file) => (
                            <div key={file.id} style={{ padding: "0.6rem", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.12)", fontSize: "0.82rem" }}>
                              <strong>{file.title}</strong>
                              <p style={{ opacity: 0.8, marginTop: "2px" }}>{file.content}</p>
                            </div>
                          ))}
                      </div>
                    )}

                    {activeAdminTab === "members" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        <form onSubmit={(e) => void handleAddOrUpdateMember(e)} style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                          <Input placeholder="Full Name" value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} required />
                          <Input placeholder="Authorized Gmail ID" type="email" value={newMemberEmail} onChange={(e) => setNewMemberEmail(e.target.value)} required />
                          <Input placeholder="Mobile Number" value={newMemberPhone} onChange={(e) => setNewMemberPhone(e.target.value)} />
                          <Input placeholder="Father's Name" value={newMemberFather} onChange={(e) => setNewMemberFather(e.target.value)} />
                          <Input placeholder="Mother's Name" value={newMemberMother} onChange={(e) => setNewMemberMother(e.target.value)} />
                          <Input placeholder="Address" value={newMemberAddress} onChange={(e) => setNewMemberAddress(e.target.value)} />
                          <Input placeholder="Skills (comma separated)" value={newMemberSkills} onChange={(e) => setNewMemberSkills(e.target.value)} />
                          <Button type="submit" size="sm" disabled={portalBusy}>
                            <Plus style={{ width: "14px", height: "14px", marginRight: "6px" }} /> Save &amp; Authorize Member
                          </Button>
                        </form>

                        {filteredMembers.map((m) => (
                          <div key={m.email} style={{ padding: "0.6rem", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.12)", fontSize: "0.8rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                            <div>
                              <strong>{m.name}</strong> ({m.role === "super_admin" ? "Super Admin" : "Member"})
                              <div style={{ opacity: 0.8, wordBreak: "break-all" }}>{m.email} · {m.phone}</div>
                              <div style={{ opacity: 0.7 }}>Skills: {m.skills.join(", ")}</div>
                            </div>
                            {m.role !== "super_admin" && (
                              <Button type="button" variant="ghost" size="icon" onClick={() => void handleDeleteMember(m.email)} title="Revoke Access">
                                <Trash2 style={{ width: "15px", height: "15px", color: "#ef4444" }} />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {authError && <p className="auth-error" role="alert">{authError}</p>}
                <DialogFooter style={{ marginTop: "0.85rem", gap: "0.4rem" }}>
                  <Button variant="outline" onClick={() => void handleSignOut()} disabled={authBusy}>
                    <LogOut aria-hidden="true" /> Sign out
                  </Button>
                  <DialogClose asChild><Button>Close</Button></DialogClose>
                </DialogFooter>
              </>
            ) : showMemberDashboard ? (
              /* 3. REGULAR TEAM MEMBER DASHBOARD (RIGHT PROFILE CARD ONLY) */
              <>
                <DialogHeader>
                  <p className="eyebrow">KYXGO AUTHORISED TEAM WORKSPACE</p>
                  <DialogTitle>Welcome, {currentMember?.name ?? activePortalEmail}</DialogTitle>
                </DialogHeader>

                {portalToast && (
                  <p className="auth-notice" role="status" style={{ marginBottom: "0.75rem" }}>
                    {portalToast}
                  </p>
                )}

                <section className="account-dashboard" aria-label="Member profile card">
                  <div style={{ padding: "0.85rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", background: "rgba(255,255,255,0.03)", display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.84rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.35rem" }}>
                      <strong style={{ fontSize: "1rem" }}>{currentMember?.name ?? "Kyxgo Member"}</strong>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.72rem", padding: "2px 8px", borderRadius: "9999px", background: "rgba(34,197,94,0.15)", color: "#4ade80", fontWeight: 600 }}>
                        <CheckCircle2 style={{ width: "12px", height: "12px" }} /> Authorised by Kyxgo
                      </span>
                    </div>
                    <div style={{ wordBreak: "break-all" }}><strong>Email:</strong> {activePortalEmail}</div>
                    {currentMember && (
                      <>
                        <div><strong>Phone:</strong> {currentMember.phone}</div>
                        <div><strong>Father's Name:</strong> {currentMember.fatherName}</div>
                        <div><strong>Mother's Name:</strong> {currentMember.motherName}</div>
                        <div><strong>Address:</strong> {currentMember.address}</div>
                        <div>
                          <strong>Skills:</strong>{" "}
                          {currentMember.skills.map((skill) => (
                            <span key={skill} style={{ display: "inline-block", padding: "1px 7px", marginRight: "4px", marginTop: "2px", borderRadius: "4px", background: "rgba(59,130,246,0.18)", fontSize: "0.75rem" }}>
                              {skill}
                            </span>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <div style={{ marginTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <Button
                      type="button"
                      onClick={() => void handleMarkDailyAttendance()}
                      disabled={isPresentToday || portalBusy}
                      style={{
                        width: "100%",
                        backgroundColor: isPresentToday ? "#16a34a" : "#2563eb",
                        color: "#ffffff",
                        fontWeight: 700,
                      }}
                    >
                      {isPresentToday ? `A.D Marked Today (${todayIST}) ✅` : "A.D — Mark Today's Attendance"}
                    </Button>
                    <Button asChild variant="outline" style={{ width: "100%" }}>
                      <a href={kyxgoConfig.whatsappLink} target="_blank" rel="noreferrer">
                        <MessageSquare style={{ width: "15px", height: "15px", marginRight: "6px" }} /> Join Official WhatsApp
                      </a>
                    </Button>
                  </div>

                  <form onSubmit={(e) => void handleSendHelpMessage(e)} style={{ marginTop: "0.75rem", display: "flex", gap: "0.4rem" }}>
                    <div style={{ position: "relative", flex: 1 }}>
                      <HelpCircle style={{ width: "15px", height: "15px", position: "absolute", left: "10px", top: "11px", opacity: 0.6 }} />
                      <Input
                        placeholder="Help: Message Aditya & Yash..."
                        value={helpMessage}
                        onChange={(e) => setHelpMessage(e.target.value)}
                        style={{ paddingLeft: "32px" }}
                      />
                    </div>
                    <Button type="submit" variant="secondary" disabled={portalBusy || !helpMessage.trim()}>
                      <Send style={{ width: "15px", height: "15px" }} />
                    </Button>
                  </form>
                </section>

                {authError && <p className="auth-error" role="alert">{authError}</p>}
                <DialogFooter style={{ marginTop: "0.85rem", gap: "0.4rem" }}>
                  <Button variant="outline" onClick={() => void handleSignOut()} disabled={authBusy}>
                    <LogOut aria-hidden="true" /> Sign out
                  </Button>
                  <DialogClose asChild><Button>Close</Button></DialogClose>
                </DialogFooter>
              </>
            ) : entryGate === "super_admin" ? (
              /* SUPER ADMIN (K) LOGIN FORM: ONLY EMAIL + "baby" CODE */
              <>
                <DialogHeader>
                  <p className="eyebrow">KYXGO CORE · SUPER ADMIN GATE (K)</p>
                  <DialogTitle>Direct Executive Entry</DialogTitle>
                  <DialogDescription>Enter Super Admin Email and Code to open Command Center.</DialogDescription>
                </DialogHeader>
                <form className="auth-form" onSubmit={handleAuthSubmit} noValidate>
                  <div className="form-field">
                    <Label htmlFor="super-email">Super Admin Email</Label>
                    <Input id="super-email" type="email" autoComplete="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required />
                  </div>
                  <div className="form-field">
                    <Label htmlFor="super-code">Secret Code</Label>
                    <Input id="super-code" type="password" placeholder="Enter code" value={adminCodeInput} onChange={(e) => setAdminCodeInput(e.target.value)} required />
                  </div>
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  <Button
                    type="submit"
                    disabled={authBusy || !isSubmitUnlocked}
                    style={{
                      backgroundColor: isSubmitUnlocked ? "#2563eb" : "#4b5563",
                      color: "#ffffff",
                      opacity: isSubmitUnlocked ? 1 : 0.65,
                      cursor: isSubmitUnlocked ? "pointer" : "not-allowed",
                    }}
                  >
                    {authBusy ? "Entering…" : "Enter Command Center"} <ArrowRight aria-hidden="true" />
                  </Button>
                </form>
              </>
            ) : entryGate === "member" ? (
              /* REGULAR MEMBER (ADMIN) LOGIN FORM: EMAIL + PASSWORD + CONFIRM PASSWORD + "babyBablu" */
              <>
                <DialogHeader>
                  <p className="eyebrow">KYXGO TEAM PORTAL</p>
                  <DialogTitle>Authorized Member Access</DialogTitle>
                  <DialogDescription>Enter your whitelisted Email, Password, Confirm Password, and Admin Code.</DialogDescription>
                </DialogHeader>
                <form className="auth-form" onSubmit={handleAuthSubmit} noValidate>
                  <div className="form-field">
                    <Label htmlFor="member-email">Email ID</Label>
                    <Input id="member-email" type="email" autoComplete="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required />
                  </div>
                  <div className="form-field">
                    <Label htmlFor="member-password">Password</Label>
                    <Input id="member-password" type="password" autoComplete="new-password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} required />
                  </div>
                  <div className="form-field">
                    <Label htmlFor="member-confirm-password">Confirm Password</Label>
                    <Input id="member-confirm-password" type="password" autoComplete="new-password" value={authConfirmPassword} onChange={(e) => setAuthConfirmPassword(e.target.value)} required />
                  </div>
                  <div className="form-field">
                    <Label htmlFor="member-admin-code">Admin Code</Label>
                    <Input id="member-admin-code" type="password" placeholder="Enter Admin Code" value={adminCodeInput} onChange={(e) => setAdminCodeInput(e.target.value)} required />
                  </div>
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  <Button
                    type="submit"
                    disabled={authBusy || !isSubmitUnlocked}
                    style={{
                      backgroundColor: isSubmitUnlocked ? "#2563eb" : "#4b5563",
                      color: "#ffffff",
                      opacity: isSubmitUnlocked ? 1 : 0.65,
                      cursor: isSubmitUnlocked ? "pointer" : "not-allowed",
                    }}
                  >
                    {authBusy ? "Verifying…" : "Admin"} <ArrowRight aria-hidden="true" />
                  </Button>
                </form>
              </>
            ) : (
              /* NORMAL PUBLIC USER LOGIN / REGISTER FORM */
              <>
                <DialogHeader>
                  <p className="eyebrow">Kyxgo account</p>
                  <DialogTitle>{authMode === "sign-up" ? "Create your account" : authMode === "password-reset" ? "Reset your password" : "Sign in"}</DialogTitle>
                  <DialogDescription>Sign in or create a free Kyxgo account.</DialogDescription>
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
                  <div className="form-field">
                    <Label htmlFor="auth-email">Email</Label>
                    <Input id="auth-email" type="email" autoComplete="email" maxLength={AUTH_LIMITS.email} value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} required />
                  </div>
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
                    </div>
                  )}
                  {authMode === "sign-in" && (
                    <Button type="button" variant="link" className="auth-inline-link" onClick={() => changeAuthMode("password-reset")}>Forgot password?</Button>
                  )}
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  {authNotice && <p className="auth-notice" role="status">{authNotice}</p>}
                  <Button type="submit" className="button-glow" disabled={authBusy || !isSubmitUnlocked}>
                    {authBusy ? "Processing…" : authMode === "sign-up" ? "Create account" : authMode === "password-reset" ? "Send reset email" : "Sign in"}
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
