import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

/**
 * Minimal, dependency-free auth for /admin — a signed, expiring cookie.
 *
 * Credentials: ADMIN_USER + ADMIN_PASSWORD (set them in .env.local / Vercel env).
 * With nothing set, local development defaults are used so `npm run dev` just works; the panel
 * warns and refuses to persist with the default password in production. The cookie is an HMAC
 * over its own expiry, keyed by the credentials, so it cannot be forged without them and dies
 * on its own.
 */

export const COOKIE = "fu_admin";
const MAX_AGE = 7 * 24 * 60 * 60; // 7 days
const DEFAULT_USER = "furs";
const DEFAULT_PASS = "furs-admin";
const PEPPER = "furs_ua/admin/v2";

export const configuredUser = () => process.env.ADMIN_USER || DEFAULT_USER;
export const configuredPassword = () => process.env.ADMIN_PASSWORD || DEFAULT_PASS;
export const usingDefaultPassword = () => !process.env.ADMIN_PASSWORD;

const secret = () => crypto.createHash("sha256").update(`${configuredUser()}:${configuredPassword()}::${PEPPER}`).digest();

function sign(exp: number) {
  return crypto.createHmac("sha256", secret()).update(String(exp)).digest("base64url");
}

export function makeToken() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  return `${exp}.${sign(exp)}`;
}

export function verifyToken(token: string | undefined): boolean {
  if (!token) return false;
  const [expRaw, mac] = token.split(".");
  const exp = Number(expRaw);
  if (!exp || !mac || exp * 1000 < Date.now()) return false;
  const expected = sign(exp);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const safeEqual = (input: unknown, expected: string) => {
  const a = Buffer.from(String(input ?? ""));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export function credentialsOk(username: unknown, password: unknown): boolean {
  // compare both regardless of the first result, to keep timing flat
  const u = safeEqual(username, configuredUser());
  const p = safeEqual(password, configuredPassword());
  return u && p;
}

export async function isAuthed(): Promise<boolean> {
  const jar = await cookies();
  return verifyToken(jar.get(COOKIE)?.value);
}

export const cookieOptions = {
  httpOnly: true as const,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE,
};
