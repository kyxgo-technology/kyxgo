import { z } from "zod";

export const CONTACT_LIMITS = {
  name: 80,
  email: 254,
  subject: 120,
  message: 3000,
} as const;

export const CONTACT_COOLDOWN_MS = 60_000;

export type ContactFields = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

export function sanitizeContactText(value: string, allowNewlines = false) {
  const controlCharacters = allowNewlines
    ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
    : /[\u0000-\u001F\u007F]/g;
  return value.replace(controlCharacters, "");
}

export const contactSchema = z.object({
  name: z
    .string()
    .max(CONTACT_LIMITS.name, "Name must be 80 characters or fewer.")
    .transform((value) => sanitizeContactText(value).trim())
    .pipe(
      z
        .string()
        .min(2, "Enter your name.")
        .max(CONTACT_LIMITS.name, "Name must be 80 characters or fewer.")
        .regex(/^[\p{L}\p{M} .'-]+$/u, "Use letters, spaces, apostrophes, or hyphens."),
    ),
  email: z
    .string()
    .max(CONTACT_LIMITS.email, "Email must be 254 characters or fewer.")
    .transform((value) => sanitizeContactText(value).trim())
    .pipe(z.string().email("Enter a valid email address.").max(CONTACT_LIMITS.email)),
  subject: z
    .string()
    .max(CONTACT_LIMITS.subject, "Subject must be 120 characters or fewer.")
    .transform((value) => sanitizeContactText(value).trim())
    .pipe(
      z
        .string()
        .min(3, "Subject must be at least 3 characters.")
        .max(CONTACT_LIMITS.subject, "Subject must be 120 characters or fewer."),
    ),
  message: z
    .string()
    .max(CONTACT_LIMITS.message, "Message must be 3,000 characters or fewer.")
    .transform((value) => sanitizeContactText(value, true).trim())
    .pipe(
      z
        .string()
        .min(20, "Message must be at least 20 characters.")
        .max(CONTACT_LIMITS.message, "Message must be 3,000 characters or fewer."),
    ),
});

export function canSubmitContact(lastSubmittedAt: number | null, now: number) {
  return lastSubmittedAt === null || now - lastSubmittedAt >= CONTACT_COOLDOWN_MS;
}