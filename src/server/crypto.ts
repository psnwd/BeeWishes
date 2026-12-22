import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// These HKDF info strings are baked into existing ciphertexts and owner-code
// digests. Keep the legacy "tindra" prefix after the BeeWishes rename so data
// encrypted before the rebrand still decrypts and verifies.
const DATA_CONTEXT = "tindra:field-encryption:v1";
const AUTH_CONTEXT = "tindra:owner-key-auth:v1";

let dataKey: Buffer | null = null;
let authKey: Buffer | null = null;

function parseMasterKey(raw: string): Buffer {
  const value = String(raw || "").trim();
  if (/^[0-9a-f]{64}$/i.test(value)) return Buffer.from(value, "hex");
  const b64 = Buffer.from(value, "base64");
  if (b64.length === 32 && b64.toString("base64").replace(/=+$/, "") === value.replace(/=+$/, "")) return b64;
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function ensureCrypto(): void {
  if (dataKey && authKey) return;
  const explicit = process.env.ENCRYPTION_KEY || "";
  let ikm: Buffer | undefined;
  if (explicit.trim()) {
    ikm = parseMasterKey(explicit);
  } else {
    const dataDir = path.join(process.cwd(), "data");
    const keyFile = path.join(dataDir, "encryption.key");
    try {
      if (fs.existsSync(keyFile)) {
        const saved = fs.readFileSync(keyFile, "utf8").trim();
        if (/^[0-9a-f]{64}$/i.test(saved)) ikm = Buffer.from(saved, "hex");
      }
      if (!ikm) {
        ikm = crypto.randomBytes(32);
        fs.mkdirSync(dataDir, { recursive: true });
        fs.writeFileSync(keyFile, `${ikm.toString("hex")}\n`, { encoding: "utf8", mode: 0o600 });
        console.warn("ENCRYPTION_KEY is not set; generated data/encryption.key.");
      }
    } catch (err) {
      throw new Error(`Cannot load or create data/encryption.key: ${(err as Error).message}. Set ENCRYPTION_KEY instead.`);
    }
  }
  dataKey = Buffer.from(crypto.hkdfSync("sha256", ikm, Buffer.alloc(0), DATA_CONTEXT, 32));
  authKey = Buffer.from(crypto.hkdfSync("sha256", ikm, Buffer.alloc(0), AUTH_CONTEXT, 32));
}

export function encryptText(plaintext: string | null | undefined, aad: string): Buffer | null {
  ensureCrypto();
  if (plaintext === null || plaintext === undefined) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", dataKey!, iv);
  cipher.setAAD(Buffer.from(String(aad), "utf8"));
  const ciphertext = Buffer.concat([cipher.update(String(plaintext), "utf8"), cipher.final()]);
  return Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), ciphertext]);
}

export function decryptText(envelope: Buffer | Uint8Array | null | undefined, aad: string): string | null {
  ensureCrypto();
  if (envelope === null || envelope === undefined) return null;
  const buf = Buffer.isBuffer(envelope) ? envelope : Buffer.from(envelope);
  if (buf.length < 29 || buf[0] !== 1) throw new Error("Unsupported ciphertext envelope");
  const iv = buf.subarray(1, 13);
  const tag = buf.subarray(13, 29);
  const ciphertext = buf.subarray(29);
  const decipher = crypto.createDecipheriv("aes-256-gcm", dataKey!, iv);
  decipher.setAAD(Buffer.from(String(aad), "utf8"));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

export function normalizeOwnerKey(value: unknown): string {
  return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashOwnerKey(rawKey: string): string {
  ensureCrypto();
  const normalized = normalizeOwnerKey(rawKey);
  return crypto.createHmac("sha256", authKey!).update(`owner:${normalized}`).digest("hex");
}

export function verifyOwnerKeyHash(storedHash: string, rawKey: string): boolean {
  const provided = normalizeOwnerKey(rawKey);
  if (!provided || typeof storedHash !== "string" || storedHash.length !== 64) return false;
  const expected = Buffer.from(storedHash, "hex");
  const actual = Buffer.from(hashOwnerKey(provided), "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export function hashGiftToken(token: string): string {
  ensureCrypto();
  return crypto.createHmac("sha256", authKey!).update(`gift-token:${String(token || "")}`).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
