import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scrypt = promisify(scryptCallback);

export const PASSWORD_MIN_LENGTH = 12;

export function normalizeUsername(value) {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase();
}

export function isValidUsername(username) {
  return /^[a-z0-9._-]{3,32}$/.test(username);
}

export function isValidPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= PASSWORD_MIN_LENGTH &&
    password.length <= 1024
  );
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64);
  return {
    passwordSalt: salt.toString("hex"),
    passwordHash: derivedKey.toString("hex"),
  };
}

export async function verifyPassword(password, passwordHash, passwordSalt) {
  const expectedHash = Buffer.from(passwordHash, "hex");
  const actualHash = await scrypt(password, Buffer.from(passwordSalt, "hex"), 64);
  return (
    expectedHash.length === actualHash.length &&
    timingSafeEqual(expectedHash, actualHash)
  );
}

export function createSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}
