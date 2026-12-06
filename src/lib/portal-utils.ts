import { kyxgoConfig } from "@/config/kyxgoConfig";
import { authEmailSchema } from "@/lib/auth-validation";

export type KyxgoRole = "super_admin" | "member";
export type PortalGate = "super_admin" | "member";
export type PortalEntryError =
  | "invalid-email"
  | "unauthorized-super-admin"
  | "invalid-super-admin-code"
  | "invalid-member-code";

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

export function getPortalEntryError(
  email: string,
  code: string,
  gate: PortalGate,
): PortalEntryError | null {
  const parsedEmail = authEmailSchema.safeParse(email);
  if (!parsedEmail.success) return "invalid-email";

  if (gate === "super_admin") {
    const authorized = kyxgoConfig.superAdminEmails.some(
      (adminEmail) => normalizeMemberEmail(adminEmail) === parsedEmail.data,
    );
    if (!authorized) return "unauthorized-super-admin";
    return code === kyxgoConfig.superAdminCode ? null : "invalid-super-admin-code";
  }

  return code === kyxgoConfig.memberAdminCode ? null : "invalid-member-code";
}