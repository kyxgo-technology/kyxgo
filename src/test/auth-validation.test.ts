import { describe, expect, it } from "vitest";

import {
  authEmailSchema,
  displayNameSchema,
  getFirebaseAuthErrorMessage,
  isAuthCooldownActive,
  sanitizeAuthEmail,
  strongPasswordSchema,
} from "@/lib/auth-validation";

describe("account input rules", () => {
  it("requires a password with at least 8 characters", () => {
    expect(strongPasswordSchema.safeParse("Kyxgo!20").success).toBe(true);
    expect(strongPasswordSchema.safeParse("Kyxgo!2").success).toBe(false);
  });

  it("requires uppercase, lowercase, a number, and a special character", () => {
    for (const password of ["kyxgo!2026", "KYXGO!2026", "Kyxgo!abcd", "Kyxgo2026"]) {
      expect(strongPasswordSchema.safeParse(password).success).toBe(false);
    }
    expect(strongPasswordSchema.safeParse("Kyxgo!2026").success).toBe(true);
  });

  it("sanitizes and validates email addresses", () => {
    expect(sanitizeAuthEmail("  USER\n@Example.com ")).toBe("user@example.com");
    expect(authEmailSchema.safeParse("person@example.com").success).toBe(true);
    expect(authEmailSchema.safeParse("not-an-email").success).toBe(false);
  });

  it("requires a two-character display name after sanitizing", () => {
    expect(displayNameSchema.safeParse("  Yash   Kumar  ").data).toBe("Yash Kumar");
    expect(displayNameSchema.safeParse(" ").success).toBe(false);
  });

  it("blocks repeated attempts until the cooldown expires", () => {
    expect(isAuthCooldownActive(10_000, 14_999, 5_000)).toBe(true);
    expect(isAuthCooldownActive(10_000, 15_000, 5_000)).toBe(false);
    expect(isAuthCooldownActive(null, 15_000, 5_000)).toBe(false);
  });

  it("shows clear Firebase sign-in errors without revealing whether an email is registered", () => {
    expect(getFirebaseAuthErrorMessage({ code: "auth/invalid-email" }, "sign-in")).toBe(
      "Enter a valid email address.",
    );
    expect(getFirebaseAuthErrorMessage({ code: "auth/wrong-password" }, "sign-in")).toBe(
      "The email or password is incorrect. Check your details or create an account.",
    );
    expect(getFirebaseAuthErrorMessage({ code: "auth/user-not-found" }, "sign-in")).toBe(
      "The email or password is incorrect. Check your details or create an account.",
    );
    expect(getFirebaseAuthErrorMessage({ code: "auth/network-request-failed" }, "sign-in")).toBe(
      "We couldn't reach the sign-in service. Check your connection and try again.",
    );
  });

  it("shows the account and password-reset Firebase errors", () => {
    expect(getFirebaseAuthErrorMessage({ code: "auth/email-already-in-use" }, "sign-up")).toBe(
      "An account already uses this email. Try signing in instead.",
    );
    expect(getFirebaseAuthErrorMessage({ code: "auth/operation-not-allowed" }, "sign-up")).toBe(
      "Email and password sign-in isn't enabled for this project yet.",
    );
    expect(getFirebaseAuthErrorMessage(new Error("unknown"), "password-reset")).toBe(
      "We couldn't send the reset email. Check the address and try again.",
    );
  });
});