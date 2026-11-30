import { z } from "zod";

export const AUTH_LIMITS = {
  email: 254,
  displayName: 60,
  password: 128,
} as const;

export const AUTH_SUBMIT_COOLDOWN_MS = 8_000;

export function sanitizeAuthEmail(value: string) {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim().toLowerCase();
}

export function sanitizeDisplayName(value: string) {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
}

export const authEmailSchema = z
  .string()
  .max(AUTH_LIMITS.email)
  .transform(sanitizeAuthEmail)
  .pipe(z.string().email().max(AUTH_LIMITS.email));

export const displayNameSchema = z
  .string()
  .max(AUTH_LIMITS.displayName)
  .transform(sanitizeDisplayName)
  .pipe(z.string().min(2).max(AUTH_LIMITS.displayName));

export const strongPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(AUTH_LIMITS.password, "Password must be 128 characters or fewer.")
  .regex(/[a-z]/, "Add a lowercase letter.")
  .regex(/[A-Z]/, "Add an uppercase letter.")
  .regex(/[0-9]/, "Add a number.")
  .regex(/[^A-Za-z0-9]/, "Add a special character.");

export function isAuthCooldownActive(lastAttemptAt: number | null, now: number, cooldownMs: number) {
  return lastAttemptAt !== null && now - lastAttemptAt < cooldownMs;
}