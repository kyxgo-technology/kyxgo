import { describe, expect, it } from "vitest";

import {
  authEmailSchema,
  displayNameSchema,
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
});