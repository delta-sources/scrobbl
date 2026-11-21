import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { AppError } from "./errors.js";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const VERSION = "v1";

export function parseEncryptionKey(value: string): Buffer {
  let key: Buffer;
  try {
    key = Buffer.from(value, "base64");
  } catch {
    throw new AppError("TOKEN_ENCRYPTION_KEY must be valid base64", 500, "INVALID_ENCRYPTION_KEY");
  }
  if (key.length !== 32) {
    throw new AppError("TOKEN_ENCRYPTION_KEY must decode to 32 bytes", 500, "INVALID_ENCRYPTION_KEY");
  }
  return key;
}

export function encryptString(plaintext: string, key: Buffer): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64"), tag.toString("base64"), ciphertext.toString("base64")].join(".");
}

export function decryptString(payload: string, key: Buffer): string {
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new AppError("Encrypted value has invalid format", 500, "INVALID_ENCRYPTED_VALUE");
  }
  const [, ivRaw, tagRaw, ciphertextRaw] = parts;
  if (!ivRaw || !tagRaw || !ciphertextRaw) {
    throw new AppError("Encrypted value has invalid format", 500, "INVALID_ENCRYPTED_VALUE");
  }
  try {
    const iv = Buffer.from(ivRaw, "base64");
    const tag = Buffer.from(tagRaw, "base64");
    const ciphertext = Buffer.from(ciphertextRaw, "base64");
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return plaintext.toString("utf8");
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("Failed to decrypt value", 500, "DECRYPTION_FAILED");
  }
}
