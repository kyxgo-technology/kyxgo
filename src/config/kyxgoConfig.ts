export interface KyxgoMemberRecord {
  name: string;
  email: string;
  phone: string;
  fatherName: string;
  motherName: string;
  address: string;
  skills: string[];
  role: "super_admin" | "member";
  isAuthorized: boolean;
}

export interface KyxgoDocumentRecord {
  id: string;
  category: "copyright" | "company";
  title: string;
  content: string;
  uploadedBy: string;
  visibleToMembers: boolean;
}

export const kyxgoConfig = {
  brand: {
    name: "Kyxgo Technology",
    domain: "https://kyxgo.dpdns.org/",
    host: "kyxgo.dpdns.org",
    contactEmail: "adityarai0133@gmail.com",
    region: "INDEPENDENT · INDIA",
  },
  firebase: {
    apiKey: "AIzaSyBbDck24DJ-udQpClYIyK0S5YtFGOpf5FE",
    authDomain: "kyxgo-technology.firebaseapp.com",
    projectId: "kyxgo-technology",
    storageBucket: "kyxgo-technology.firebasestorage.app",
    messagingSenderId: "13010340788",
    appId: "1:13010340788:web:e4cc5d43bbf48016d500e1",
    measurementId: "G-LK68VMD4J3",
  },
  superAdminEmails: ["adityarai0133@gmail.com", "yk6651723@gmail.com"] as const,
  superAdminCode: "baby",
  memberAdminCode: "babyBablu",
  whatsappLink: "https://chat.whatsapp.com/LHo0yKqhcHyHPnbHEGMwWA?s=sw&p=a&iam=2",
  attendance: {
    timeZone: "Asia/Kolkata",
    resetHour: 0,
    resetMinute: 0,
    collections: {
      members: "kyxgo_members",
      attendance: "kyxgo_attendance",
      logs: "kyxgo_logs",
      files: "kyxgo_files",
    },
  },
  initialDocuments: [
    {
      id: "domain-cert-kyxgo-dpdns-org",
      category: "company",
      title: "Domain Ownership Certificate — kyxgo.dpdns.org",
      content:
        "Registered Domain: kyxgo.dpdns.org | Registrant: Aditya Rai (adityarai0133@gmail.com) | Registrar: DigitalPlat Domain | Issued: 2026-12-01 | Expiry: 2027-12-01",
      uploadedBy: "adityarai0133@gmail.com",
      visibleToMembers: true,
    },
  ] satisfies KyxgoDocumentRecord[],
  initialMembers: [
    {
      name: "Aditya Rai",
      email: "adityarai0133@gmail.com",
      phone: "Founder & Lead Developer",
      fatherName: "Kyxgo Executive",
      motherName: "Kyxgo Executive",
      address: "Laksar, Haridwar, Uttarakhand",
      skills: ["Systems", "Security", "Full-Stack", "Kyxgo OS"],
      role: "super_admin",
      isAuthorized: true,
    },
    {
      name: "Yash",
      email: "yk6651723@gmail.com",
      phone: "Co-Lead & CTO",
      fatherName: "Kyxgo Executive",
      motherName: "Kyxgo Executive",
      address: "Laksar, Haridwar, Uttarakhand",
      skills: ["Architecture", "Administration", "Operations"],
      role: "super_admin",
      isAuthorized: true,
    },
    {
      name: "Ayush Roy",
      email: "roy685826@gmail.com",
      phone: "+91 82739 23346",
      fatherName: "Mr. Chandrashekhar Roy",
      motherName: "Mrs. Punam Devi",
      address: "Loco Colony, Laksar, Haridwar",
      skills: ["JavaScript", "Editing", "Graphics"],
      role: "member",
      isAuthorized: true,
    },
    {
      name: "Aditya Raj",
      email: "adityaraj.pending@kyxgo.local",
      phone: "+91 85328 49731",
      fatherName: "Dhananjay Raj",
      motherName: "Baby Singh",
      address: "Sant Nagar Colony, Laksar",
      skills: ["Python Basics"],
      role: "member",
      isAuthorized: true,
    },
  ] satisfies KyxgoMemberRecord[],
  functionsRegion: "asia-south1",
} as const;

export function normalizeEmail(email?: string | null): string {
  return (email ?? "").toLowerCase().trim();
}

export function isSuperAdminEmail(email?: string | null): boolean {
  const clean = normalizeEmail(email);
  if (!clean) return false;
  return kyxgoConfig.superAdminEmails.some((adminEmail) => normalizeEmail(adminEmail) === clean);
}

export function isAuthorizedMemberEmail(
  email: string | null | undefined,
  membersList: readonly KyxgoMemberRecord[] = kyxgoConfig.initialMembers
): boolean {
  const clean = normalizeEmail(email);
  if (!clean) return false;
  return membersList.some((m) => m.isAuthorized && normalizeEmail(m.email) === clean);
}

export function getTodayISTDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: kyxgoConfig.attendance.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function getNowISTTimestamp(): string {
  return new Date().toLocaleString("en-IN", {
    timeZone: kyxgoConfig.attendance.timeZone,
  });
}
