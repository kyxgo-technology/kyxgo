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

export type FirebaseAuthOperation = "sign-in" | "sign-up" | "password-reset" | "sign-out";

export function getFirebaseAuthErrorMessage(error: unknown, operation: FirebaseAuthOperation) {
  const code =
    typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
      ? error.code
      : "";

  switch (code) {
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
      return "The email or password is incorrect. Check your details or create an account.";
    case "auth/email-already-in-use":
      return "An account already uses this email. Try signing in instead.";
    case "auth/weak-password":
      return "Choose a stronger password and try again.";
    case "auth/network-request-failed":
      return "We couldn't reach the sign-in service. Check your connection and try again.";
    case "auth/too-many-requests":
      return "There have been too many attempts. Please wait a moment and try again.";
    case "auth/operation-not-allowed":
      return "Email and password sign-in isn't enabled for this project yet.";
    case "auth/user-disabled":
      return "This account is currently disabled. Contact Kyxgo for help.";
    default:
      if (operation === "password-reset") {
        return "We couldn't send the reset email. Check the address and try again.";
      }
      if (operation === "sign-out") {
        return "We couldn't sign you out. Please try again.";
      }
      if (operation === "sign-up") {
        return "We couldn't create your account. Please try again.";
      }
      return "Sign-in didn't work. Please try again.";
  }
}