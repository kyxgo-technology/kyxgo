import { kyxgoConfig } from "@/config/kyxgoConfig";

export type KyxgoRole = "super_admin" | "member";

export type KyxgoMember = {
  uid: string;
  name: string;
  email: string;
  phone: string;
  father_name: string;
  mother_name: string;
  address: string;
  skills: string[];
  role: KyxgoRole;
  is_authorized: boolean;
  created_at?: unknown;
};

export function getIstDateString(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: kyxgoConfig.attendance.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) throw new Error("Could not determine the India attendance date.");
  return `${year}-${month}-${day}`;
}

export function isAuthorizedMember(value: unknown): value is KyxgoMember {
  if (typeof value !== "object" || value === null) return false;
  const profile = value as Partial<KyxgoMember>;
  return profile.is_authorized === true && (profile.role === "member" || profile.role === "super_admin");
}

export function isSuperAdmin(value: unknown): value is KyxgoMember {
  return isAuthorizedMember(value) && value.role === "super_admin";
}

export function normalizeMemberEmail(value: string) {
  return value.trim().toLowerCase();
}