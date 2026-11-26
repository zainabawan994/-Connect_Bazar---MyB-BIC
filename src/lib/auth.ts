import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { db, type Shop } from "./db";

// Sessions live in the DB; the cookie only holds a random token.
db.exec(`CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, role TEXT NOT NULL, shop_id INTEGER, created_at TEXT DEFAULT (datetime('now')))`);
try { db.exec("ALTER TABLE shops ADD COLUMN pin_hash TEXT"); } catch {}
try { db.exec("ALTER TABLE shops ADD COLUMN email TEXT"); } catch {}
db.exec("CREATE UNIQUE INDEX IF NOT EXISTS shops_email ON shops(email)");
// Demo shops get a login email so the seeded data can sign in with email too.
db.exec("UPDATE shops SET email = slug || '@bazaarlink.test' WHERE email IS NULL");
// Demo shops get PIN 1234 so the seeded data is usable; admin-created shops get the PIN the admin sets.
for (const s of db.prepare("SELECT id FROM shops WHERE pin_hash IS NULL").all() as { id: number }[])
  db.prepare("UPDATE shops SET pin_hash=? WHERE id=?").run(hashPin("1234"), s.id);

const COOKIE = "bl_session";
export const digits = (s: string) => String(s ?? "").replace(/\D/g, "");

// Used for both shop passwords and the old numeric PINs.
export function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}
export function checkPin(pin: string, stored: string | null) {
  if (!stored) return false;
  const [salt, hash] = stored.split(":");
  const a = scryptSync(pin, salt, 32), b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

// shortcut: in-memory lockout (resets on restart), move to DB table before pilot
const fails = new Map<string, { n: number; until: number }>();
export function lockedOut(key: string) {
  const f = fails.get(key);
  return !!f && f.n >= 5 && f.until > Date.now();
}
export function noteFail(key: string) {
  const f = fails.get(key) ?? { n: 0, until: 0 };
  f.n = f.until < Date.now() && f.n >= 5 ? 1 : f.n + 1;
  if (f.n >= 5) f.until = Date.now() + 10 * 60_000;
  fails.set(key, f);
}
export const clearFails = (key: string) => fails.delete(key);

// shortcut: single admin from env (demo default below), add admin users + MFA before pilot
export const ADMIN_LOGIN = process.env.ADMIN_LOGIN ?? "admin";
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin123";

export async function startSession(role: "admin" | "shop", shopId: number | null) {
  const token = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions (token, role, shop_id) VALUES (?,?,?)").run(token, role, shopId);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: (await headers()).get("x-forwarded-proto") === "https", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function endSession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) db.prepare("DELETE FROM sessions WHERE token=?").run(t);
  jar.delete(COOKIE);
}
export async function currentUser() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  return (db.prepare("SELECT role, shop_id FROM sessions WHERE token=? AND created_at > datetime('now','-7 days')").get(t) as
    { role: "admin" | "shop"; shop_id: number | null } | undefined) ?? null;
}

export async function requireAdmin() {
  const u = await currentUser();
  if (u?.role !== "admin") redirect("/login");
}
// Returns the logged-in shopkeeper's shop; bounces anyone else (admin may view any shop).
export async function requireShop(slug: string): Promise<Shop> {
  const u = await currentUser();
  const shop = db.prepare(`SELECT s.*, c.name cat, c.name_ur cat_ur, c.icon FROM shops s JOIN categories c ON c.id=s.category_id WHERE s.slug=?`).get(slug) as Shop | undefined;
  if (!u) redirect("/login");
  if (!shop || (u.role === "shop" && u.shop_id !== shop.id)) redirect("/dashboard");
  return shop;
}
