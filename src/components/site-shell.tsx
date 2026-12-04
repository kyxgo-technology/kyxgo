import { createContext, useContext, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Crown,
  Eye,
  FileText,
  Fingerprint,
  FolderLock,
  HelpCircle,
  KeyRound,
  LockKeyhole,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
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
  visibleToMembers?: boolean;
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

const SUPER_ADMIN_LIST = ["adityarai0133@gmail.com", "yk6651723@gmail.com"];
const SUPER_ADMIN_CODE = "baby";
const MEMBER_ADMIN_CODE = "babyBablu";

const UI = {
  glassPanel: {
    background: "linear-gradient(145deg, rgba(15, 23, 42, 0.94), rgba(9, 13, 24, 0.98))",
    border: "1px solid rgba(56, 189, 248, 0.2)",
    boxShadow: "0 24px 60px -15px rgba(0, 0, 0, 0.85), 0 0 30px rgba(37, 99, 235, 0.12)",
    backdropFilter: "blur(18px)",
    color: "#f8fafc",
  },
  card: {
    background: "rgba(15, 23, 42, 0.65)",
    border: "1px solid rgba(148, 163, 184, 0.14)",
    borderRadius: "14px",
    padding: "1rem",
  },
  input: {
    background: "rgba(2, 6, 23, 0.75)",
    border: "1px solid rgba(148, 163, 184, 0.22)",
    borderRadius: "10px",
    color: "#f8fafc",
  },
  pillBar: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "5px",
    borderRadius: "12px",
    background: "rgba(2, 6, 23, 0.8)",
    border: "1px solid rgba(148, 163, 184, 0.16)",
    marginBottom: "0.75rem",
  },
} as const;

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
  const [files, setFiles] = useState<VaultFile[]>([...kyxgoConfig.initialDocuments]);
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTab>("logs");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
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
      SUPER_ADMIN_LIST.includes(activePortalEmail) ||
      currentMember?.role === "super_admin"
    );
  }, [activePortalEmail, currentMember]);

  const isPresentToday = useMemo(() => {
    if (!activePortalEmail) return false;
    return todayPresentEmails.includes(activePortalEmail);
  }, [activePortalEmail, todayPresentEmails]);

  const isFormReady = useMemo(() => {
    const cleanEmail = authEmail.toLowerCase().trim();
    if (entryGate === "super_admin") {
      return SUPER_ADMIN_LIST.includes(cleanEmail) && adminCodeInput.trim() === SUPER_ADMIN_CODE;
    }
    if (entryGate === "member") {
      const isWhitelisted = members.some(
        (m) => m.isAuthorized && m.email.toLowerCase().trim() === cleanEmail
      );
      return (
        isWhitelisted &&
        authPassword.length >= 6 &&
        authPassword === authConfirmPassword &&
        adminCodeInput.trim() === MEMBER_ADMIN_CODE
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

      // 1. Sync Members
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

      // 2. Sync Attendance
      const attSnap = await getDocs(collection(db, "kyxgo_attendance"));
      const presentToday: string[] = [];
      attSnap.forEach((d) => {
        const data = d.data() as { memberEmail?: string; dateIST?: string };
        if (data.dateIST === getTodayISTDate() && data.memberEmail) {
          presentToday.push(data.memberEmail.toLowerCase());
        }
      });
      setTodayPresentEmails(presentToday);

      // 3. Sync Company & Copyright Documents
      const filesSnap = await getDocs(collection(db, "kyxgo_files"));
      if (filesSnap.empty) {
        for (const seedDoc of kyxgoConfig.initialDocuments) {
          await setDoc(doc(db, "kyxgo_files", seedDoc.id), {
            category: seedDoc.category,
            title: seedDoc.title,
            content: seedDoc.content,
            uploadedBy: seedDoc.uploadedBy,
            visibleToMembers: seedDoc.visibleToMembers,
            createdAt: serverTimestamp(),
          });
        }
        setFiles([...kyxgoConfig.initialDocuments]);
      } else {
        const loadedFiles: VaultFile[] = [];
        filesSnap.forEach((d) => {
          const data = d.data() as Omit<VaultFile, "id">;
          loadedFiles.push({ id: d.id, ...data });
        });
        setFiles(loadedFiles);
      }

      // 4. Sync Logs (Super Admin only)
      const checkEmail = (userEmail ?? activePortalEmail ?? "").toLowerCase();
      if (SUPER_ADMIN_LIST.includes(checkEmail)) {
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
    const cleanEmail = authEmail.toLowerCase().trim();
    setAuthError("");
    setAuthNotice("");

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setAuthError("Please enter a valid email address.");
      return;
    }

    // 1. SUPER ADMIN (K GATE): ONLY EMAIL + "baby" CODE
    if (entryGate === "super_admin") {
      if (!SUPER_ADMIN_LIST.includes(cleanEmail)) {
        setAuthError(`Access Denied: "${cleanEmail}" is not authorized for Executive K access.`);
        void writeAuditLog(cleanEmail, "DENIED_K_GATE", "Non-super-admin attempted secret K login.");
        return;
      }
      if (adminCodeInput.trim() !== SUPER_ADMIN_CODE) {
        setAuthError("Invalid Secret Code.");
        return;
      }
      setSuperAdminSessionEmail(cleanEmail);
      setAdminCodeInput("");
      void writeAuditLog(cleanEmail, "SUPER_ADMIN_LOGIN", "Direct entry via Secret K Gate.");
      void syncPortalFromFirestore(cleanEmail);
      return;
    }

    // 2. REGULAR TEAM MEMBER (ADMIN GATE): EMAIL + PASSWORD + CONFIRM PASSWORD + "babyBablu"
    if (entryGate === "member") {
      const matchedMember = members.find(
        (m) => m.isAuthorized && m.email.toLowerCase().trim() === cleanEmail
      );
      if (!matchedMember) {
        setAuthError(`Access Denied: "${cleanEmail}" is not authorized by Kyxgo Technology.`);
        void writeAuditLog(cleanEmail, "DENIED_LOGIN", "Unauthorized email attempted Admin login.");
        return;
      }
      if (!authPassword || authPassword.length < 6) {
        setAuthError("Password must be at least 6 characters.");
        return;
      }
      if (authPassword !== authConfirmPassword) {
        setAuthError("Password and Confirm Password do not match.");
        return;
      }
      if (adminCodeInput.trim() !== MEMBER_ADMIN_CODE) {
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
            // Allow verified whitelist + code session
          }
        }
        if (user) setSignedInUser(user);
        setMemberSessionEmail(cleanEmail);
        setAuthPassword("");
        setAuthConfirmPassword("");
        setAdminCodeInput("");
        void writeAuditLog(cleanEmail, "MEMBER_LOGIN", `Authorized member ${matchedMember.name} entered portal.`);
        void syncPortalFromFirestore(cleanEmail);
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    // 3. NORMAL PUBLIC USER FLOW
    const validatedEmail = authEmailSchema.safeParse(cleanEmail);
    if (!validatedEmail.success) {
      setAuthError("Enter a valid email address.");
      return;
    }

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
    // Strictly restricted to the logged-in member's own email ONLY
    const ownEmail = memberSessionEmail?.toLowerCase().trim();
    if (!ownEmail || isPresentToday) return;
    setPortalBusy(true);
    try {
      const db = getClientFirestore();
      const dateStr = getTodayISTDate();
      const docId = `${ownEmail}_${dateStr}`;
      await setDoc(doc(db, "kyxgo_attendance", docId), {
        memberEmail: ownEmail,
        dateIST: dateStr,
        markedAt: serverTimestamp(),
      });
      await writeAuditLog(ownEmail, "ATTENDANCE_AD", `Marked own daily A.D attendance for ${dateStr} (IST).`);
      setTodayPresentEmails((prev) => [...prev, ownEmail]);
      setPortalToast(`Attendance (A.D) marked for ${dateStr}! Resets at 12:00 AM IST.`);
      await syncPortalFromFirestore(ownEmail);
    } catch {
      setPortalToast("Could not save attendance. Check Firestore rules.");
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
        role: SUPER_ADMIN_LIST.includes(cleanEmail) ? "super_admin" : "member",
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
    if (SUPER_ADMIN_LIST.includes(targetEmail.toLowerCase())) {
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
        visibleToMembers: category === "company",
        createdAt: serverTimestamp(),
      });
      await writeAuditLog(
        activePortalEmail ?? "super_admin",
        "FILE_ADDED",
        `Added ${category} file: ${newFileTitle.trim()}`
      );
      setNewFileTitle("");
      setNewFileContent("");
      setPortalToast("Document saved to Kyxgo Vault.");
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
      setNotificationsOpen(false);
      setAdminCodeInput("");
    } catch (error) {
      setAuthError(getFirebaseAuthErrorMessage(error, "sign-out"));
    } finally {
      setAuthBusy(false);
    }
  }

  function switchGate(gate: EntryGate) {
    setEntryGate(gate);
    setNotificationsOpen(false);
    setAuthError("");
    setAuthNotice("");
    setPortalToast("");
    setAuthPassword("");
    setAuthConfirmPassword("");
    setAdminCodeInput("");
  }

  function openAuthModal() {
    setEntryGate("public");
    setNotificationsOpen(false);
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
      setNotificationsOpen(false);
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

  const recentHelpTickets = useMemo(() => {
    return logs.filter((l) => l.actionType === "HELP_TICKET").slice(0, 5);
  }, [logs]);

  const totalAlertsCount = missedAttendanceMembers.length + recentHelpTickets.length;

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

  const otherAuthorizedMembers = useMemo(() => {
    return members.filter(
      (m) => m.isAuthorized && m.email.toLowerCase().trim() !== activePortalEmail
    );
  }, [members, activePortalEmail]);

  const memberCompanyDocs = useMemo(() => {
    return files.filter((f) => f.category === "company" && f.visibleToMembers !== false);
  }, [files]);

  const siteActions = { openPrivacy: () => setPrivacyOpen(true) };

  const showSuperAdminDashboard = entryGate === "super_admin" && Boolean(superAdminSessionEmail);
  const showMemberDashboard = entryGate === "member" && Boolean(memberSessionEmail);

  const memberInitials = (currentMember?.name ?? "KM")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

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
                <Fingerprint aria-hidden="true" /> {signedInUser || superAdminSessionEmail || memberSessionEmail ? "Portal" : "Sign In"}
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
              ...UI.glassPanel,
              maxWidth: showSuperAdminDashboard ? "880px" : "500px",
              width: "94vw",
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: "20px",
              padding: "1.35rem",
            }}
          >
            {/* PREMIUM SEGMENTED ACCESS SWITCHER BAR (USER | ADMIN | K) */}
            <div style={UI.pillBar}>
              <div style={{ display: "flex", gap: "4px", flex: 1 }}>
                <button
                  type="button"
                  onClick={() => switchGate("public")}
                  style={{
                    flex: 1,
                    height: "34px",
                    borderRadius: "8px",
                    border: "none",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    transition: "all 0.2s ease",
                    background: entryGate === "public" ? "linear-gradient(135deg, #2563eb, #1d4ed8)" : "transparent",
                    color: entryGate === "public" ? "#ffffff" : "#94a3b8",
                    boxShadow: entryGate === "public" ? "0 4px 14px rgba(37, 99, 235, 0.4)" : "none",
                  }}
                >
                  <Fingerprint style={{ width: "14px", height: "14px" }} /> User
                </button>
                <button
                  type="button"
                  onClick={() => switchGate("member")}
                  style={{
                    flex: 1,
                    height: "34px",
                    borderRadius: "8px",
                    border: "none",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    transition: "all 0.2s ease",
                    background: entryGate === "member" ? "linear-gradient(135deg, #2563eb, #1d4ed8)" : "transparent",
                    color: entryGate === "member" ? "#ffffff" : "#94a3b8",
                    boxShadow: entryGate === "member" ? "0 4px 14px rgba(37, 99, 235, 0.4)" : "none",
                  }}
                >
                  <Shield style={{ width: "14px", height: "14px" }} /> Admin
                </button>
              </div>
              <button
                type="button"
                onClick={() => switchGate("super_admin")}
                title="Kyxgo Core"
                aria-label="Kyxgo Core"
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "10px",
                  border: entryGate === "super_admin" ? "1px solid #60a5fa" : "1px solid rgba(148, 163, 184, 0.22)",
                  background: entryGate === "super_admin" ? "linear-gradient(135deg, #3b82f6, #1d4ed8)" : "rgba(15, 23, 42, 0.9)",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: "0.85rem",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                  boxShadow: entryGate === "super_admin" ? "0 0 18px rgba(59, 130, 246, 0.55)" : "none",
                  transition: "all 0.2s ease",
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
                  <p className="eyebrow" style={{ color: "#38bdf8" }}>KYXGO ACCOUNT</p>
                  <DialogTitle style={{ fontSize: "1.35rem", fontWeight: 700 }}>Kyxgo Account Dashboard</DialogTitle>
                  <DialogDescription style={{ color: "#94a3b8" }}>Your account details and product shortcuts.</DialogDescription>
                </DialogHeader>
                <section className="account-dashboard" aria-label="Account overview">
                  <div className="account-identity" style={UI.card}>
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
                <DialogFooter style={{ marginTop: "1rem" }}>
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
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", position: "relative" }}>
                    <div>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "3px 10px", borderRadius: "9999px", background: "rgba(56, 189, 248, 0.12)", border: "1px solid rgba(56, 189, 248, 0.3)", color: "#38bdf8", fontSize: "0.72rem", fontWeight: 700, marginBottom: "6px" }}>
                        <Crown style={{ width: "13px", height: "13px" }} /> EXECUTIVE COMMAND CENTER
                      </div>
                      <DialogTitle style={{ fontSize: "1.35rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
                        Kyxgo Core Control
                      </DialogTitle>
                    </div>

                    {/* WORKING CLICKABLE NOTIFICATION BELL BUTTON */}
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen((prev) => !prev)}
                      aria-label="Open notifications"
                      title="View Attendance & Help Notifications"
                      style={{
                        position: "relative",
                        width: "42px",
                        height: "42px",
                        borderRadius: "12px",
                        background: notificationsOpen ? "rgba(37, 99, 235, 0.35)" : "rgba(15, 23, 42, 0.9)",
                        border: notificationsOpen ? "1px solid #38bdf8" : "1px solid rgba(148, 163, 184, 0.25)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <Bell style={{ width: "18px", height: "18px", color: "#f8fafc" }} />
                      {totalAlertsCount > 0 && (
                        <span
                          style={{
                            position: "absolute",
                            top: "-5px",
                            right: "-5px",
                            background: "linear-gradient(135deg, #ef4444, #dc2626)",
                            color: "#fff",
                            fontSize: "0.68rem",
                            fontWeight: 800,
                            borderRadius: "9999px",
                            padding: "1px 6px",
                            boxShadow: "0 0 10px rgba(239, 68, 68, 0.6)",
                          }}
                        >
                          {totalAlertsCount}
                        </span>
                      )}
                    </button>
                  </div>
                </DialogHeader>

                {/* INTERACTIVE NOTIFICATION DRAWER WHEN BELL IS CLICKED */}
                {notificationsOpen && (
                  <div
                    style={{
                      marginTop: "0.65rem",
                      padding: "0.9rem",
                      borderRadius: "14px",
                      background: "rgba(2, 6, 23, 0.95)",
                      border: "1px solid rgba(56, 189, 248, 0.35)",
                      boxShadow: "0 14px 35px rgba(0, 0, 0, 0.75)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.6rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.84rem", color: "#38bdf8", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <Bell style={{ width: "14px", height: "14px" }} /> Executive Alerts ({todayIST} IST)
                      </strong>
                      <button
                        type="button"
                        onClick={() => setNotificationsOpen(false)}
                        style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", fontSize: "0.75rem" }}
                      >
                        Close ✕
                      </button>
                    </div>

                    {missedAttendanceMembers.length > 0 ? (
                      <div style={{ padding: "0.6rem 0.75rem", borderRadius: "10px", background: "rgba(239, 68, 68, 0.12)", border: "1px solid rgba(239, 68, 68, 0.3)", fontSize: "0.78rem" }}>
                        <strong style={{ color: "#fca5a5", display: "block" }}>
                          Pending Today's A.D Attendance ({missedAttendanceMembers.length}):
                        </strong>
                        <span style={{ color: "#fecaca" }}>
                          {missedAttendanceMembers.map((m) => `${m.name} (${m.phone})`).join(" · ")}
                        </span>
                      </div>
                    ) : (
                      <div style={{ fontSize: "0.78rem", color: "#4ade80" }}>
                        ✅ All authorized members have marked today's attendance!
                      </div>
                    )}

                    {recentHelpTickets.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                        <strong style={{ fontSize: "0.76rem", color: "#94a3b8" }}>Recent Help Messages:</strong>
                        {recentHelpTickets.map((ticket) => (
                          <div key={ticket.id} style={{ padding: "0.5rem 0.65rem", borderRadius: "8px", background: "rgba(30, 41, 59, 0.65)", fontSize: "0.76rem" }}>
                            <strong style={{ color: "#38bdf8" }}>{ticket.actorEmail}:</strong>{" "}
                            <span style={{ color: "#e2e8f0" }}>{ticket.details}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Live KPI Strip */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.55rem", margin: "0.6rem 0" }}>
                  <div style={{ ...UI.card, padding: "0.65rem 0.8rem" }}>
                    <div style={{ fontSize: "0.7rem", color: "#94a3b8", textTransform: "uppercase" }}>IST Date</div>
                    <div style={{ fontSize: "0.92rem", fontWeight: 700, color: "#38bdf8", marginTop: "2px" }}>{todayIST}</div>
                  </div>
                  <div style={{ ...UI.card, padding: "0.65rem 0.8rem" }}>
                    <div style={{ fontSize: "0.7rem", color: "#94a3b8", textTransform: "uppercase" }}>Present Today</div>
                    <div style={{ fontSize: "0.92rem", fontWeight: 700, color: "#4ade80", marginTop: "2px" }}>{todayPresentEmails.length} Active</div>
                  </div>
                  <div style={{ ...UI.card, padding: "0.65rem 0.8rem" }}>
                    <div style={{ fontSize: "0.7rem", color: "#94a3b8", textTransform: "uppercase" }}>Pending A.D</div>
                    <div style={{ fontSize: "0.92rem", fontWeight: 700, color: missedAttendanceMembers.length > 0 ? "#f87171" : "#4ade80", marginTop: "2px" }}>
                      {missedAttendanceMembers.length} Pending
                    </div>
                  </div>
                </div>

                {portalToast && (
                  <div
                    role="status"
                    style={{
                      padding: "0.65rem 0.85rem",
                      borderRadius: "10px",
                      background: "rgba(34, 197, 94, 0.14)",
                      border: "1px solid rgba(34, 197, 94, 0.35)",
                      color: "#86efac",
                      fontSize: "0.82rem",
                      marginBottom: "0.65rem",
                    }}
                  >
                    {portalToast}
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {/* Modern Tab Navigation */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                    {(
                      [
                        { id: "logs", label: "Logs", icon: FileText },
                        { id: "copyright", label: "Copyright File", icon: ShieldCheck },
                        { id: "company", label: "Company File", icon: FolderLock },
                        { id: "members", label: "Member List", icon: Users },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = activeAdminTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveAdminTab(tab.id)}
                          style={{
                            padding: "0.45rem 0.85rem",
                            borderRadius: "10px",
                            border: active ? "1px solid rgba(56, 189, 248, 0.45)" : "1px solid rgba(148, 163, 184, 0.18)",
                            background: active ? "linear-gradient(135deg, #2563eb, #1d4ed8)" : "rgba(15, 23, 42, 0.7)",
                            color: active ? "#ffffff" : "#cbd5e1",
                            fontSize: "0.8rem",
                            fontWeight: 600,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            cursor: "pointer",
                            transition: "all 0.2s ease",
                          }}
                        >
                          <Icon style={{ width: "14px", height: "14px" }} /> {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Search Input */}
                  <div style={{ position: "relative" }}>
                    <Search style={{ width: "15px", height: "15px", position: "absolute", left: "12px", top: "11px", color: "#64748b" }} />
                    <Input
                      placeholder="Search logs, members, or skills..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{ ...UI.input, paddingLeft: "35px", height: "38px", fontSize: "0.85rem" }}
                    />
                  </div>

                  {/* Scrollable Workspace Area */}
                  <div style={{ maxHeight: "360px", overflowY: "auto", paddingRight: "0.2rem" }}>
                    {activeAdminTab === "logs" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                        {missedAttendanceMembers.length > 0 && (
                          <div
                            style={{
                              padding: "0.85rem",
                              borderRadius: "12px",
                              border: "1px solid rgba(248, 113, 113, 0.4)",
                              background: "linear-gradient(135deg, rgba(127, 29, 29, 0.35), rgba(15, 23, 42, 0.8))",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "#fca5a5", fontSize: "0.84rem" }}>
                              <AlertTriangle style={{ width: "15px", height: "15px", color: "#ef4444" }} />
                              Missed Today's Attendance ({todayIST} IST)
                            </div>
                            <p style={{ fontSize: "0.8rem", color: "#fecaca", marginTop: "4px" }}>
                              {missedAttendanceMembers.map((m) => `${m.name} (${m.phone})`).join(" · ")}
                            </p>
                          </div>
                        )}

                        {filteredLogs.length === 0 ? (
                          <div style={{ ...UI.card, textAlign: "center", color: "#94a3b8", fontSize: "0.84rem" }}>
                            No activity logs yet. Member logins, A.D check-ins, and Help messages appear here in real time.
                          </div>
                        ) : (
                          filteredLogs.map((log) => (
                            <div key={log.id} style={{ ...UI.card, padding: "0.75rem 0.9rem" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.35rem" }}>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.76rem", fontWeight: 700, color: "#38bdf8" }}>
                                  <span style={{ padding: "2px 7px", borderRadius: "6px", background: "rgba(56, 189, 248, 0.15)" }}>
                                    {log.actionType}
                                  </span>
                                  {log.actorEmail}
                                </span>
                                <span style={{ fontSize: "0.72rem", color: "#64748b" }}>{log.createdAtText}</span>
                              </div>
                              <p style={{ marginTop: "6px", fontSize: "0.83rem", color: "#e2e8f0" }}>{log.details}</p>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {(activeAdminTab === "copyright" || activeAdminTab === "company") && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        <form onSubmit={(e) => void handleAddVaultFile(e, activeAdminTab)} style={{ ...UI.card, display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#38bdf8" }}>
                            Add New {activeAdminTab === "copyright" ? "Copyright Record" : "Company File"}
                          </div>
                          <Input style={UI.input} placeholder="Document Title" value={newFileTitle} onChange={(e) => setNewFileTitle(e.target.value)} required />
                          <Input style={UI.input} placeholder="Document Link / Reference Notes" value={newFileContent} onChange={(e) => setNewFileContent(e.target.value)} required />
                          <Button type="submit" size="sm" disabled={portalBusy} style={{ background: "linear-gradient(135deg, #2563eb, #1d4ed8)", color: "#fff" }}>
                            <Plus style={{ width: "14px", height: "14px", marginRight: "6px" }} /> Save to Vault
                          </Button>
                        </form>
                        {files
                          .filter((f) => f.category === activeAdminTab)
                          .map((file) => (
                            <div key={file.id} style={UI.card}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                                <strong style={{ color: "#f8fafc", fontSize: "0.9rem", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                  <Award style={{ width: "15px", height: "15px", color: "#38bdf8" }} /> {file.title}
                                </strong>
                                <span style={{ fontSize: "0.68rem", fontWeight: 700, padding: "2px 8px", borderRadius: "9999px", background: "rgba(34, 197, 94, 0.15)", color: "#4ade80" }}>
                                  VERIFIED RECORD
                                </span>
                              </div>
                              <p style={{ color: "#cbd5e1", fontSize: "0.82rem", marginTop: "6px", lineHeight: 1.5 }}>{file.content}</p>
                            </div>
                          ))}
                      </div>
                    )}

                    {activeAdminTab === "members" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                        <form onSubmit={(e) => void handleAddOrUpdateMember(e)} style={{ ...UI.card, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#38bdf8" }}>
                            Authorize / Edit Team Member
                          </div>
                          <Input style={UI.input} placeholder="Full Name" value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} required />
                          <Input style={UI.input} placeholder="Authorized Gmail ID" type="email" value={newMemberEmail} onChange={(e) => setNewMemberEmail(e.target.value)} required />
                          <Input style={UI.input} placeholder="Mobile Number" value={newMemberPhone} onChange={(e) => setNewMemberPhone(e.target.value)} />
                          <Input style={UI.input} placeholder="Father's Name" value={newMemberFather} onChange={(e) => setNewMemberFather(e.target.value)} />
                          <Input style={UI.input} placeholder="Mother's Name" value={newMemberMother} onChange={(e) => setNewMemberMother(e.target.value)} />
                          <Input style={UI.input} placeholder="Address" value={newMemberAddress} onChange={(e) => setNewMemberAddress(e.target.value)} />
                          <Input style={UI.input} placeholder="Skills (comma separated)" value={newMemberSkills} onChange={(e) => setNewMemberSkills(e.target.value)} />
                          <Button type="submit" size="sm" disabled={portalBusy} style={{ background: "linear-gradient(135deg, #2563eb, #1d4ed8)", color: "#fff" }}>
                            <UserCheck style={{ width: "14px", height: "14px", marginRight: "6px" }} /> Save &amp; Authorize Member
                          </Button>
                        </form>

                        {filteredMembers.map((m) => (
                          <div key={m.email} style={{ ...UI.card, display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.6rem" }}>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                                <strong style={{ color: "#f8fafc", fontSize: "0.92rem" }}>{m.name}</strong>
                                <span
                                  style={{
                                    fontSize: "0.68rem",
                                    fontWeight: 700,
                                    padding: "2px 8px",
                                    borderRadius: "9999px",
                                    background: m.role === "super_admin" ? "rgba(56, 189, 248, 0.16)" : "rgba(34, 197, 94, 0.15)",
                                    color: m.role === "super_admin" ? "#38bdf8" : "#4ade80",
                                  }}
                                >
                                  {m.role === "super_admin" ? "SUPER ADMIN" : "AUTHORISED"}
                                </span>
                              </div>
                              <div style={{ color: "#94a3b8", fontSize: "0.8rem", marginTop: "3px", wordBreak: "break-all" }}>
                                {m.email} · {m.phone}
                              </div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "6px" }}>
                                {m.skills.map((skill) => (
                                  <span key={skill} style={{ fontSize: "0.7rem", padding: "2px 8px", borderRadius: "6px", background: "rgba(37, 99, 235, 0.2)", color: "#93c5fd" }}>
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            </div>
                            {m.role !== "super_admin" && (
                              <Button type="button" variant="ghost" size="icon" onClick={() => void handleDeleteMember(m.email)} title="Revoke Access">
                                <Trash2 style={{ width: "16px", height: "16px", color: "#f87171" }} />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {authError && <p className="auth-error" role="alert">{authError}</p>}
                <DialogFooter style={{ marginTop: "1rem", gap: "0.5rem" }}>
                  <Button variant="outline" onClick={() => void handleSignOut()} disabled={authBusy}>
                    <LogOut aria-hidden="true" /> Sign out
                  </Button>
                  <DialogClose asChild><Button>Close</Button></DialogClose>
                </DialogFooter>
              </>
            ) : showMemberDashboard ? (
              /* 3. REGULAR TEAM MEMBER: OWN CARD (EDIT/ATTENDANCE) + TEAM DIRECTORY (VIEW-ONLY) */
              <>
                <DialogHeader>
                  <p className="eyebrow" style={{ color: "#38bdf8" }}>KYXGO AUTHORISED WORKSPACE</p>
                  <DialogTitle style={{ fontSize: "1.3rem", fontWeight: 800 }}>Your Profile &amp; Team Directory</DialogTitle>
                </DialogHeader>

                {portalToast && (
                  <div
                    role="status"
                    style={{
                      padding: "0.65rem 0.85rem",
                      borderRadius: "10px",
                      background: "rgba(34, 197, 94, 0.14)",
                      border: "1px solid rgba(34, 197, 94, 0.35)",
                      color: "#86efac",
                      fontSize: "0.82rem",
                      marginBottom: "0.65rem",
                    }}
                  >
                    {portalToast}
                  </div>
                )}

                <section aria-label="Member profile card">
                  {/* 1. OWN PROFILE CARD (CAN MARK OWN ATTENDANCE ONLY) */}
                  <div
                    style={{
                      padding: "1.1rem",
                      borderRadius: "16px",
                      border: "1px solid rgba(56, 189, 248, 0.32)",
                      background: "linear-gradient(145deg, rgba(30, 41, 59, 0.78), rgba(15, 23, 42, 0.96))",
                      boxShadow: "0 12px 30px rgba(0, 0, 0, 0.45)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.75rem",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.6rem", flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                        <div
                          style={{
                            width: "44px",
                            height: "44px",
                            borderRadius: "12px",
                            background: "linear-gradient(135deg, #2563eb, #38bdf8)",
                            color: "#ffffff",
                            fontWeight: 800,
                            fontSize: "1rem",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {memberInitials}
                        </div>
                        <div>
                          <strong style={{ fontSize: "1.05rem", color: "#f8fafc", display: "block" }}>
                            {currentMember?.name ?? "Kyxgo Member"} <span style={{ fontSize: "0.72rem", color: "#38bdf8" }}>(You)</span>
                          </strong>
                          <span style={{ fontSize: "0.78rem", color: "#94a3b8", wordBreak: "break-all" }}>
                            {activePortalEmail}
                          </span>
                        </div>
                      </div>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          fontSize: "0.72rem",
                          padding: "4px 10px",
                          borderRadius: "9999px",
                          background: "rgba(34, 197, 94, 0.16)",
                          border: "1px solid rgba(34, 197, 94, 0.35)",
                          color: "#4ade80",
                          fontWeight: 700,
                        }}
                      >
                        <CheckCircle2 style={{ width: "13px", height: "13px" }} /> Authorised by Kyxgo
                      </span>
                    </div>

                    {currentMember && (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.55rem", paddingTop: "0.55rem", borderTop: "1px solid rgba(148, 163, 184, 0.14)", fontSize: "0.8rem" }}>
                        <div>
                          <span style={{ color: "#64748b", display: "block", fontSize: "0.7rem" }}>MOBILE</span>
                          <span style={{ color: "#e2e8f0", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <Phone style={{ width: "12px", height: "12px", color: "#38bdf8" }} /> {currentMember.phone}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: "#64748b", display: "block", fontSize: "0.7rem" }}>FATHER'S NAME</span>
                          <span style={{ color: "#e2e8f0" }}>{currentMember.fatherName}</span>
                        </div>
                        <div>
                          <span style={{ color: "#64748b", display: "block", fontSize: "0.7rem" }}>MOTHER'S NAME</span>
                          <span style={{ color: "#e2e8f0" }}>{currentMember.motherName}</span>
                        </div>
                        <div>
                          <span style={{ color: "#64748b", display: "block", fontSize: "0.7rem" }}>ADDRESS</span>
                          <span style={{ color: "#e2e8f0", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <MapPin style={{ width: "12px", height: "12px", color: "#38bdf8" }} /> {currentMember.address}
                          </span>
                        </div>
                      </div>
                    )}

                    {currentMember && currentMember.skills.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", paddingTop: "0.35rem" }}>
                        {currentMember.skills.map((skill) => (
                          <span
                            key={skill}
                            style={{
                              padding: "3px 9px",
                              borderRadius: "8px",
                              background: "rgba(37, 99, 235, 0.22)",
                              border: "1px solid rgba(59, 130, 246, 0.3)",
                              color: "#93c5fd",
                              fontSize: "0.74rem",
                              fontWeight: 600,
                            }}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* OWN ATTENDANCE BUTTON INSIDE OWN CARD ONLY */}
                    <Button
                      type="button"
                      onClick={() => void handleMarkDailyAttendance()}
                      disabled={isPresentToday || portalBusy}
                      style={{
                        width: "100%",
                        height: "42px",
                        borderRadius: "12px",
                        marginTop: "0.25rem",
                        background: isPresentToday
                          ? "linear-gradient(135deg, #16a34a, #15803d)"
                          : "linear-gradient(135deg, #2563eb, #1d4ed8)",
                        boxShadow: isPresentToday
                          ? "0 6px 20px rgba(22, 163, 74, 0.35)"
                          : "0 6px 20px rgba(37, 99, 235, 0.4)",
                        color: "#ffffff",
                        fontWeight: 700,
                      }}
                    >
                      {isPresentToday ? `Your A.D Marked Today (${todayIST}) ✅` : "A.D — Mark Your Today's Attendance"}
                    </Button>
                  </div>

                  {/* 2. OTHER TEAM MEMBERS DIRECTORY (VIEW-ONLY — NO EDIT, NO ATTENDANCE BUTTON) */}
                  {otherAuthorizedMembers.length > 0 && (
                    <div style={{ ...UI.card, marginTop: "0.8rem", padding: "0.85rem" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.55rem" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.76rem", fontWeight: 700, color: "#38bdf8", textTransform: "uppercase" }}>
                          <Users style={{ width: "14px", height: "14px" }} /> Kyxgo Team Directory
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.68rem", color: "#94a3b8", background: "rgba(148, 163, 184, 0.12)", padding: "2px 8px", borderRadius: "9999px" }}>
                          <Eye style={{ width: "11px", height: "11px" }} /> View Only
                        </span>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                        {otherAuthorizedMembers.map((other) => {
                          const otherPresent = todayPresentEmails.includes(other.email.toLowerCase().trim());
                          return (
                            <div
                              key={other.email}
                              style={{
                                padding: "0.7rem 0.8rem",
                                borderRadius: "12px",
                                background: "rgba(2, 6, 23, 0.65)",
                                border: "1px solid rgba(148, 163, 184, 0.14)",
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.35rem",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.35rem" }}>
                                <strong style={{ fontSize: "0.88rem", color: "#f8fafc" }}>
                                  {other.name}{" "}
                                  <span style={{ fontSize: "0.7rem", color: "#94a3b8", fontWeight: 500 }}>
                                    ({other.role === "super_admin" ? "Executive" : "Member"})
                                  </span>
                                </strong>
                                <span
                                  style={{
                                    fontSize: "0.68rem",
                                    fontWeight: 700,
                                    padding: "2px 8px",
                                    borderRadius: "9999px",
                                    background: otherPresent ? "rgba(34, 197, 94, 0.15)" : "rgba(245, 158, 11, 0.15)",
                                    color: otherPresent ? "#4ade80" : "#fbbf24",
                                  }}
                                >
                                  {otherPresent ? "A.D Present ✅" : "A.D Pending"}
                                </span>
                              </div>
                              <div style={{ fontSize: "0.76rem", color: "#94a3b8", wordBreak: "break-all" }}>
                                {other.email} · {other.phone}
                              </div>
                              <div style={{ fontSize: "0.74rem", color: "#cbd5e1" }}>
                                Father: {other.fatherName} · Address: {other.address}
                              </div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "2px" }}>
                                {other.skills.map((skill) => (
                                  <span key={skill} style={{ fontSize: "0.68rem", padding: "1px 7px", borderRadius: "6px", background: "rgba(37, 99, 235, 0.18)", color: "#93c5fd" }}>
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 3. OFFICIAL COMPANY DOCUMENTS (VIEW-ONLY) */}
                  {memberCompanyDocs.length > 0 && (
                    <div style={{ ...UI.card, marginTop: "0.8rem", padding: "0.85rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.76rem", fontWeight: 700, color: "#38bdf8", textTransform: "uppercase", marginBottom: "0.45rem" }}>
                        <FolderLock style={{ width: "14px", height: "14px" }} /> Official Company Documents
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                        {memberCompanyDocs.map((docItem) => (
                          <div
                            key={docItem.id}
                            style={{
                              padding: "0.6rem 0.75rem",
                              borderRadius: "10px",
                              background: "rgba(2, 6, 23, 0.65)",
                              border: "1px solid rgba(56, 189, 248, 0.18)",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.4rem", flexWrap: "wrap" }}>
                              <strong style={{ fontSize: "0.82rem", color: "#f8fafc", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                <Award style={{ width: "13px", height: "13px", color: "#38bdf8" }} /> {docItem.title}
                              </strong>
                              <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#4ade80" }}>VERIFIED</span>
                            </div>
                            <p style={{ fontSize: "0.76rem", color: "#94a3b8", marginTop: "3px", lineHeight: 1.45 }}>
                              {docItem.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 4. WHATSAPP & HELP SUPPORT */}
                  <div style={{ marginTop: "0.8rem", display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                    <Button asChild variant="outline" style={{ width: "100%", height: "40px", borderRadius: "12px" }}>
                      <a href={kyxgoConfig.whatsappLink} target="_blank" rel="noreferrer">
                        <MessageSquare style={{ width: "15px", height: "15px", marginRight: "6px", color: "#4ade80" }} /> Join Official WhatsApp
                      </a>
                    </Button>

                    <form onSubmit={(e) => void handleSendHelpMessage(e)} style={{ display: "flex", gap: "0.45rem" }}>
                      <div style={{ position: "relative", flex: 1 }}>
                        <HelpCircle style={{ width: "15px", height: "15px", position: "absolute", left: "11px", top: "12px", color: "#64748b" }} />
                        <Input
                          placeholder="Help: Message Aditya & Yash..."
                          value={helpMessage}
                          onChange={(e) => setHelpMessage(e.target.value)}
                          style={{ ...UI.input, paddingLeft: "34px", height: "40px" }}
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={portalBusy || !helpMessage.trim()}
                        style={{ height: "40px", borderRadius: "10px", background: "#2563eb", color: "#fff" }}
                      >
                        <Send style={{ width: "15px", height: "15px" }} />
                      </Button>
                    </form>
                  </div>
                </section>

                {authError && <p className="auth-error" role="alert">{authError}</p>}
                <DialogFooter style={{ marginTop: "0.9rem", gap: "0.4rem" }}>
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
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#38bdf8", fontSize: "0.74rem", fontWeight: 700 }}>
                    <Sparkles style={{ width: "13px", height: "13px" }} /> KYXGO CORE · SUPER ADMIN (K)
                  </div>
                  <DialogTitle style={{ fontSize: "1.3rem", fontWeight: 800 }}>Direct Executive Entry</DialogTitle>
                  <DialogDescription style={{ color: "#94a3b8" }}>
                    Authorized only for Aditya &amp; Yash.
                  </DialogDescription>
                </DialogHeader>
                <form className="auth-form" onSubmit={handleAuthSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "0.85rem", marginTop: "0.4rem" }}>
                  <div className="form-field">
                    <Label htmlFor="super-email" style={{ color: "#cbd5e1", fontSize: "0.8rem" }}>Executive Email</Label>
                    <Input id="super-email" type="email" autoComplete="email" placeholder="adityarai0133@gmail.com" style={UI.input} value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required />
                  </div>
                  <div className="form-field">
                    <Label htmlFor="super-code" style={{ color: "#cbd5e1", fontSize: "0.8rem" }}>Secret Access Code</Label>
                    <Input id="super-code" type="password" placeholder="••••" style={UI.input} value={adminCodeInput} onChange={(e) => setAdminCodeInput(e.target.value)} required />
                  </div>
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  <Button
                    type="submit"
                    disabled={authBusy}
                    style={{
                      height: "42px",
                      borderRadius: "12px",
                      fontWeight: 700,
                      background: isFormReady ? "linear-gradient(135deg, #2563eb, #1d4ed8)" : "#334155",
                      boxShadow: isFormReady ? "0 8px 22px rgba(37, 99, 235, 0.45)" : "none",
                      color: "#ffffff",
                      transition: "all 0.2s ease",
                    }}
                  >
                    <KeyRound style={{ width: "15px", height: "15px", marginRight: "6px" }} />
                    {authBusy ? "Entering…" : "Enter Command Center"}
                  </Button>
                </form>
              </>
            ) : entryGate === "member" ? (
              /* REGULAR MEMBER (ADMIN) LOGIN FORM */
              <>
                <DialogHeader>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#38bdf8", fontSize: "0.74rem", fontWeight: 700 }}>
                    <ShieldCheck style={{ width: "13px", height: "13px" }} /> KYXGO TEAM PORTAL
                  </div>
                  <DialogTitle style={{ fontSize: "1.3rem", fontWeight: 800 }}>Authorized Member Login</DialogTitle>
                  <DialogDescription style={{ color: "#94a3b8" }}>
                    Enter your whitelisted Email, Password, Confirm Password, and Admin Code.
                  </DialogDescription>
                </DialogHeader>
                <form className="auth-form" onSubmit={handleAuthSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "0.4rem" }}>
                  <div className="form-field">
                    <Label htmlFor="member-email" style={{ color: "#cbd5e1", fontSize: "0.8rem" }}>Email ID</Label>
                    <Input id="member-email" type="email" autoComplete="email" style={UI.input} value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required />
                  </div>
                  <div className="form-field">
                    <Label htmlFor="member-password" style={{ color: "#cbd5e1", fontSize: "0.8rem" }}>Password</Label>
                    <Input id="member-password" type="password" autoComplete="new-password" style={UI.input} value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} required />
                  </div>
                  <div className="form-field">
                    <Label htmlFor="member-confirm-password" style={{ color: "#cbd5e1", fontSize: "0.8rem" }}>Confirm Password</Label>
                    <Input id="member-confirm-password" type="password" autoComplete="new-password" style={UI.input} value={authConfirmPassword} onChange={(e) => setAuthConfirmPassword(e.target.value)} required />
                  </div>
                  <div className="form-field">
                    <Label htmlFor="member-admin-code" style={{ color: "#cbd5e1", fontSize: "0.8rem" }}>Admin Code</Label>
                    <Input id="member-admin-code" type="password" placeholder="Enter Admin Code" style={UI.input} value={adminCodeInput} onChange={(e) => setAdminCodeInput(e.target.value)} required />
                  </div>
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  <Button
                    type="submit"
                    disabled={authBusy}
                    style={{
                      height: "42px",
                      borderRadius: "12px",
                      fontWeight: 700,
                      background: isFormReady ? "linear-gradient(135deg, #2563eb, #1d4ed8)" : "#334155",
                      boxShadow: isFormReady ? "0 8px 22px rgba(37, 99, 235, 0.45)" : "none",
                      color: "#ffffff",
                      transition: "all 0.2s ease",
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
                  <p className="eyebrow" style={{ color: "#38bdf8" }}>KYXGO ACCOUNT</p>
                  <DialogTitle style={{ fontSize: "1.3rem", fontWeight: 800 }}>
                    {authMode === "sign-up" ? "Create your account" : authMode === "password-reset" ? "Reset your password" : "Sign in"}
                  </DialogTitle>
                  <DialogDescription style={{ color: "#94a3b8" }}>Sign in or create a free Kyxgo account.</DialogDescription>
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
                      <Input id="auth-name" type="text" autoComplete="name" maxLength={AUTH_LIMITS.displayName} style={UI.input} value={authName} onChange={(event) => setAuthName(event.target.value)} required />
                    </div>
                  )}
                  <div className="form-field">
                    <Label htmlFor="auth-email">Email</Label>
                    <Input id="auth-email" type="email" autoComplete="email" maxLength={AUTH_LIMITS.email} style={UI.input} value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} required />
                  </div>
                  {authMode !== "password-reset" && (
                    <div className="form-field">
                      <Label htmlFor="auth-password">Password</Label>
                      <Input id="auth-password" type="password" autoComplete={authMode === "sign-up" ? "new-password" : "current-password"} maxLength={AUTH_LIMITS.password} style={UI.input} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} required />
                    </div>
                  )}
                  {authMode === "sign-up" && (
                    <div className="form-field">
                      <Label htmlFor="auth-confirm-password">Confirm password</Label>
                      <Input id="auth-confirm-password" type="password" autoComplete="new-password" maxLength={AUTH_LIMITS.password} style={UI.input} value={authConfirmPassword} onChange={(event) => setAuthConfirmPassword(event.target.value)} required />
                    </div>
                  )}
                  {authMode === "sign-in" && (
                    <Button type="button" variant="link" className="auth-inline-link" onClick={() => changeAuthMode("password-reset")}>Forgot password?</Button>
                  )}
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  {authNotice && <p className="auth-notice" role="status">{authNotice}</p>}
                  <Button type="submit" className="button-glow" disabled={authBusy}>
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
