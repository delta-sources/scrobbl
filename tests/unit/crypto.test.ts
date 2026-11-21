import { describe, expect, it } from "vitest";
import { decryptString, encryptString, parseEncryptionKey } from "../../src/util/crypto.js";

const key = Buffer.alloc(32, 7);

describe("crypto", () => {
  it("encrypts and decrypts a string", () => {
    const encrypted = encryptString("secret-token", key);
    expect(encrypted).not.toBe("secret-token");
    expect(decryptString(encrypted, key)).toBe("secret-token");
  });

  it("produces different ciphertext for same plaintext", () => {
    const a = encryptString("secret-token", key);
    const b = encryptString("secret-token", key);
    expect(a).not.toBe(b);
  });

  it("rejects tampered ciphertext", () => {
    const encrypted = encryptString("secret-token", key);
    const parts = encrypted.split(".");
    parts[3] = Buffer.from("tampered").toString("base64");
    expect(() => decryptString(parts.join("."), key)).toThrow();
  });

  it("validates encryption key length", () => {
    expect(() => parseEncryptionKey(Buffer.alloc(16).toString("base64"))).toThrow(/32 bytes/);
  });
});
