import { describe, expect, it } from "vitest";

import {
  canSubmitContact,
  CONTACT_COOLDOWN_MS,
  CONTACT_LIMITS,
  contactSchema,
  sanitizeContactText,
  type ContactFields,
} from "@/lib/contact-validation";

const validContact: ContactFields = {
  name: "Aditya Rai",
  email: "hello@example.com",
  subject: "A software question",
  message: "I would like to learn more about Kyxgo Lite and its offline search.",
};

describe("contact input rules", () => {
  it("accepts an 80-character name and rejects a longer name", () => {
    expect(contactSchema.safeParse({ ...validContact, name: "A".repeat(CONTACT_LIMITS.name) }).success).toBe(true);
    expect(contactSchema.safeParse({ ...validContact, name: "A".repeat(CONTACT_LIMITS.name + 1) }).success).toBe(false);
  });

  it("rejects email addresses longer than 254 characters", () => {
    expect(contactSchema.safeParse({ ...validContact, email: `${"a".repeat(250)}@x.co` }).success).toBe(false);
  });

  it("accepts a 120-character subject and rejects a longer subject", () => {
    expect(contactSchema.safeParse({ ...validContact, subject: "S".repeat(CONTACT_LIMITS.subject) }).success).toBe(true);
    expect(contactSchema.safeParse({ ...validContact, subject: "S".repeat(CONTACT_LIMITS.subject + 1) }).success).toBe(false);
  });

  it("accepts a 3,000-character message and rejects a longer message", () => {
    expect(contactSchema.safeParse({ ...validContact, message: "M".repeat(CONTACT_LIMITS.message) }).success).toBe(true);
    expect(contactSchema.safeParse({ ...validContact, message: "M".repeat(CONTACT_LIMITS.message + 1) }).success).toBe(false);
  });

  it("removes control characters while preserving message line breaks", () => {
    expect(sanitizeContactText("first\u0000\nsecond", true)).toBe("first\nsecond");
  });

  it("allows one message per 60 seconds", () => {
    expect(canSubmitContact(10_000, 10_000 + CONTACT_COOLDOWN_MS - 1)).toBe(false);
    expect(canSubmitContact(10_000, 10_000 + CONTACT_COOLDOWN_MS)).toBe(true);
  });
});