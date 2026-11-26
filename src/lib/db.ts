import { DatabaseSync } from "node:sqlite";
import { randomInt } from "node:crypto";

// shortcut: local SQLite file, swap for Postgres/Supabase when deploying to Vercel (its disk is read-only)
const g = globalThis as unknown as { _db?: DatabaseSync };
export const db = g._db ?? (g._db = open());

function open() {
  // timeout: several workers open the DB at once (build, concurrent requests); wait for a lock instead of failing
  // Vercel's app folder is read-only; /tmp is the only writable place there.
  // shortcut: /tmp data resets when Vercel recycles the server, move to Postgres for real use
  const file = process.env.DB_FILE || (process.env.VERCEL ? "/tmp/bazaar.db" : "bazaar.db");
  const d = new DatabaseSync(file, { timeout: 5000 });
  d.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY, name TEXT, name_ur TEXT, icon TEXT);
    CREATE TABLE IF NOT EXISTS shops (
      id INTEGER PRIMARY KEY, slug TEXT UNIQUE, name TEXT, category_id INTEGER REFERENCES categories(id),
      area TEXT, phone TEXT, hours TEXT, map_url TEXT, about TEXT, verified INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS partnerships (
      a INTEGER REFERENCES shops(id), b INTEGER REFERENCES shops(id), PRIMARY KEY (a, b), CHECK (a < b));
    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY, shop_id INTEGER REFERENCES shops(id), title TEXT, discount INTEGER,
      description TEXT, starts TEXT, expires TEXT);
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY, shop_id INTEGER REFERENCES shops(id), name TEXT, rating INTEGER, text TEXT);
    CREATE TABLE IF NOT EXISTS referrals (
      id INTEGER PRIMARY KEY, code TEXT UNIQUE, from_shop INTEGER REFERENCES shops(id),
      to_shop INTEGER REFERENCES shops(id), status TEXT DEFAULT 'Pending', amount INTEGER,
      created_at TEXT DEFAULT (datetime('now')), expires_at TEXT DEFAULT (datetime('now', '+7 days')),
      reported_at TEXT, decided_at TEXT);
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY, shop_id INTEGER REFERENCES shops(id), name TEXT, price INTEGER);
  `);
  // one-off migration for DBs created before reviews could be hidden by admin
  try { d.exec("ALTER TABLE reviews ADD COLUMN hidden INTEGER DEFAULT 0"); } catch {}
  if (!d.prepare("SELECT 1 FROM shops LIMIT 1").get()) seed(d);
  if (!d.prepare("SELECT 1 FROM products LIMIT 1").get())
    ([[1, "Lawn 3-piece suit", 4500], [1, "Men's kurta", 2200], [2, "Peshawari chappal", 3200], [2, "Joggers", 4800],
      [3, "Lipstick", 850], [3, "Bridal kit", 15000], [4, "Atta 10kg", 1350], [5, "Screen protector", 300],
      [6, "Chicken tikka (half)", 650], [6, "Seekh kebab (4)", 480]] as const)
      .forEach((p) => d.prepare("INSERT INTO products (shop_id,name,price) VALUES (?,?,?)").run(...p));
  return d;
}

function seed(d: DatabaseSync) {
  const cats = [
    ["Clothing", "کپڑے", "👗"], ["Shoes", "جوتے", "👟"], ["Cosmetics", "کاسمیٹکس", "💄"],
    ["Grocery", "کریانہ", "🛒"], ["Mobile & Electronics", "موبائل", "📱"], ["Food", "کھانا", "🍢"],
  ];
  cats.forEach(([n, u, i]) => d.prepare("INSERT INTO categories (name, name_ur, icon) VALUES (?,?,?)").run(n, u, i));
  const shops: [string, string, number, string, string, string, string][] = [
    ["ali-garments", "Ali Garments", 1, "Main Bazaar", "0300-1234567", "10am – 9pm", "Shalwar kameez, kurtas and unstitched lawn for the whole family."],
    ["ahmed-shoes", "Ahmed Shoes", 2, "Main Bazaar", "0301-2345678", "11am – 10pm", "Peshawari chappal, school shoes and joggers."],
    ["city-cosmetics", "City Cosmetics", 3, "Kachehri Road", "0302-3456789", "10am – 8pm", "Bridal makeup, skincare and perfumes."],
    ["haripur-karyana", "Haripur Karyana", 4, "Railway Road", "0303-4567890", "8am – 11pm", "Daily grocery, atta, daal and household items."],
    ["smart-mobiles", "Smart Mobiles", 5, "GT Road", "0304-5678901", "11am – 9pm", "New and used phones, repairs and accessories."],
    ["chacha-tikka", "Chacha Tikka House", 6, "Main Bazaar", "0305-6789012", "5pm – 1am", "Chicken tikka, seekh kebab and fresh naan."],
  ];
  shops.forEach(([slug, name, cat, area, phone, hours, about]) =>
    d.prepare("INSERT INTO shops (slug,name,category_id,area,phone,hours,map_url,about) VALUES (?,?,?,?,?,?,?,?)")
      .run(slug, name, cat, area, phone, hours, `https://maps.google.com/?q=${encodeURIComponent(name + " " + area + " Haripur")}`, about));
  [[1, 2], [1, 3], [1, 6], [2, 5], [3, 4], [4, 6], [2, 6]].forEach(([a, b]) =>
    d.prepare("INSERT INTO partnerships (a,b) VALUES (?,?)").run(a, b));
  const today = new Date().toISOString().slice(0, 10);
  const plus = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  ([[2, "Winter joggers sale", 20, "All joggers 20% off for referred customers", today, plus(14)],
    [3, "Bridal package", 15, "15% off full bridal makeup kit", today, plus(30)],
    [6, "Family deal", 10, "10% off on orders above Rs 2000", today, plus(7)],
    [1, "Lawn clearance", 25, "Last season lawn at 25% off", plus(-30), plus(-1)], // expired: must stay hidden
  ] as const).forEach((o) => d.prepare("INSERT INTO offers (shop_id,title,discount,description,starts,expires) VALUES (?,?,?,?,?,?)").run(...o));
  ([[2, "Usman", 5, "Achi quality, fair price."], [2, "Sana", 4, "Staff was helpful."], [3, "Hira", 5, "Original products."],
    [6, "Bilal", 5, "Best tikka in Haripur!"], [1, "Ayesha", 4, "Good variety of lawn."]] as const)
    .forEach((r) => d.prepare("INSERT INTO reviews (shop_id,name,rating,text) VALUES (?,?,?,?)").run(...r));
}

export type Shop = { id: number; slug: string; name: string; category_id: number; area: string; phone: string;
  hours: string; map_url: string; about: string; verified: number; email: string | null; cat: string; cat_ur: string; icon: string };
export type Offer = { id: number; shop_id: number; title: string; discount: number; description: string; starts: string; expires: string };
export type Referral = { id: number; code: string; from_shop: number; to_shop: number; status: string; amount: number | null;
  created_at: string; expires_at: string; from_name: string; to_name: string };

const SHOP_SQL = `SELECT s.*, c.name cat, c.name_ur cat_ur, c.icon FROM shops s JOIN categories c ON c.id = s.category_id`;

export const categories = () => db.prepare("SELECT * FROM categories").all() as { id: number; name: string; name_ur: string; icon: string }[];
export const shops = (cat?: number) =>
  (cat ? db.prepare(`${SHOP_SQL} WHERE s.category_id = ? ORDER BY s.name`).all(cat) : db.prepare(`${SHOP_SQL} ORDER BY s.name`).all()) as Shop[];
export const shopBySlug = (slug: string) => db.prepare(`${SHOP_SQL} WHERE s.slug = ?`).get(slug) as Shop | undefined;
export const partners = (id: number) =>
  db.prepare(`${SHOP_SQL} WHERE s.id IN (SELECT b FROM partnerships WHERE a = ? UNION SELECT a FROM partnerships WHERE b = ?) ORDER BY s.name`).all(id, id) as Shop[];
export const isPartner = (x: number, y: number) =>
  !!db.prepare("SELECT 1 FROM partnerships WHERE a = ? AND b = ?").get(Math.min(x, y), Math.max(x, y));
export const activeOffers = (shopId: number) =>
  db.prepare("SELECT * FROM offers WHERE shop_id = ? AND date('now') BETWEEN starts AND expires ORDER BY discount DESC").all(shopId) as Offer[];
export const allOffers = (shopId: number) => db.prepare("SELECT * FROM offers WHERE shop_id = ? ORDER BY expires DESC").all(shopId) as Offer[];
export const reviews = (shopId: number) => db.prepare("SELECT * FROM reviews WHERE shop_id = ? AND hidden = 0 ORDER BY id DESC").all(shopId) as { name: string; rating: number; text: string }[];
export const products = (shopId: number) => db.prepare("SELECT * FROM products WHERE shop_id = ? ORDER BY id").all(shopId) as { id: number; name: string; price: number }[];

const REF_SQL = `SELECT r.*, f.name from_name, t.name to_name FROM referrals r JOIN shops f ON f.id = r.from_shop JOIN shops t ON t.id = r.to_shop`;
export const referralByCode = (code: string) => db.prepare(`${REF_SQL} WHERE r.code = ?`).get(code) as Referral | undefined;
export const referralsFor = (shopId: number) =>
  db.prepare(`${REF_SQL} WHERE r.from_shop = ? OR r.to_shop = ? ORDER BY r.id DESC`).all(shopId, shopId) as Referral[];

export function stats(shopId: number) {
  return db.prepare(`SELECT
    SUM(from_shop = ?1) sent, SUM(to_shop = ?1) received,
    SUM(to_shop = ?1 AND status = 'Both-Confirmed') confirmed,
    SUM(to_shop = ?1 AND status = 'Customer-Reported') pending
    FROM referrals`).get(shopId) as { sent: number | null; received: number | null; confirmed: number | null; pending: number | null };
}

// No 0/O/1/I so codes are easy to read aloud at the counter
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newCode = () => "BL-" + Array.from({ length: 6 }, () => ALPHA[randomInt(ALPHA.length)]).join("");
