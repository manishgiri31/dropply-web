import { describe, expect, it, beforeAll } from "vitest";
import { encryptSecret, decryptSecret } from "./encryption";
import { normalizeIndianMobile, toWhatsAppPhone, placeholderEmailForMobile, isPlaceholderEmail } from "@/lib/phone";

describe("AES-256-GCM Encryption & Indian Phone Utilities", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  });

  it("round-trips sensitive bank account strings via AES-256-GCM", () => {
    const ciphertext = encryptSecret("918273645501");
    expect(ciphertext.split(".")).toHaveLength(3);
    expect(decryptSecret(ciphertext)).toBe("918273645501");
  });

  it("rejects tampered ciphertext tags", () => {
    const [iv, tag, data] = encryptSecret("1234567890").split(".");
    const tamperedTag = `${tag[0] === "A" ? "B" : "A"}${tag.slice(1)}`;
    expect(() => decryptSecret(`${iv}.${tamperedTag}.${data}`)).toThrow();
  });

  it("normalizes Indian mobile numbers and WhatsApp E164", () => {
    expect(normalizeIndianMobile("+91 98120-55443")).toBe("9812055443");
    expect(normalizeIndianMobile("09812055443")).toBe("9812055443");
    expect(toWhatsAppPhone("98120 55443")).toBe("919812055443");
    expect(isPlaceholderEmail(placeholderEmailForMobile("9812055443"))).toBe(true);
  });
});
