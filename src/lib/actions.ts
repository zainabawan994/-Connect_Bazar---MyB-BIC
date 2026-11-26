"use server";
import { redirect } from "next/navigation";
import { db, shopBySlug, isPartner, referralByCode, newCode } from "./db";
import { cleanAnswers, ratingFrom, summaryFrom } from "./review";
import { requireAdmin, requireShop, startSession, endSession, hashPin, checkPin, digits, lockedOut, noteFail, clearFails, ADMIN_LOGIN, ADMIN_PASSWORD } from "./auth";

const back = (path: string, msg: string): never => redirect(`${path}${path.includes("?") ? "&" : "?"}msg=${encodeURIComponent(msg)}`);

export async function login(fd: FormData) {
  const who = String(fd.get("phone") ?? "").trim();
  const pin = String(fd.get("pin") ?? "");
  const key = who.toLowerCase();
  if (lockedOut(key)) back("/login", "Too many wrong tries. Wait 10 minutes and try again.");
  if (key === ADMIN_LOGIN && pin === ADMIN_PASSWORD) {
    clearFails(key);
    await startSession("admin", null);
    redirect("/admin");
  }
  // Shopkeepers sign in with the email the admin set (demo shops can also use their phone).
  const phone = digits(who);
  const rows = db.prepare("SELECT id, slug, phone, email, pin_hash FROM shops").all() as { id: number; slug: string; phone: string; email: string | null; pin_hash: string | null }[];
  const shop = who.includes("@") ? rows.find((x) => x.email?.toLowerCase() === key) : phone ? rows.find((x) => digits(x.phone) === phone) : undefined;
  if (!shop || !checkPin(pin, shop.pin_hash)) { noteFail(key); back("/login", "Wrong email or password."); }
  clearFails(key);
  await startSession("shop", shop!.id);
  redirect(`/dashboard/${shop!.slug}`);
}

export async function logout() {
  await endSession();
  redirect("/login");
}

// Customer picked a partner on the referring shop's QR page -> issue a one-time code. Not a sale.
export async function getReferral(fd: FormData) {
  const from = shopBySlug(String(fd.get("from")));
  const to = shopBySlug(String(fd.get("to")));
  if (!from || !to || !isPartner(from.id, to.id)) back(`/shop/${to?.slug ?? ""}`, "These shops are not partners.");
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    try {
      db.prepare("INSERT INTO referrals (code, from_shop, to_shop) VALUES (?,?,?)").run(code, from!.id, to!.id);
      redirect(`/shop/${to!.slug}?code=${code}`);
    } catch (e) {
      if (!String(e).includes("UNIQUE")) throw e; // redirect() also throws; let it through
    }
  }
  back(`/shop/${to!.slug}`, "Could not create a code. Please try again.");
}

// Customer at the receiving shop says "I bought something". Separate event from the scan.
export async function reportPurchase(fd: FormData) {
  const slug = String(fd.get("shop"));
  const code = String(fd.get("code") ?? "").trim().toUpperCase();
  const raw = String(fd.get("amount") ?? "").trim();
  const amount = raw === "" ? null : Number(raw);
  const shop = shopBySlug(slug);
  const page = `/shop/${slug}`;
  if (!shop) back("/", "Shop not found.");
  if (amount !== null && (!Number.isInteger(amount) || amount < 0 || amount > 10_000_000)) back(page, "Enter a valid amount (numbers only).");
  if (!code) {
    // No code: customer just picks which partner shop sent them. Weaker evidence, still needs shopkeeper confirm.
    const from = shopBySlug(String(fd.get("from") ?? ""));
    if (!from || !isPartner(from.id, shop!.id)) back(page, "Tell us which shop sent you, or enter a code.");
    db.prepare("INSERT INTO referrals (code, from_shop, to_shop, status, amount, reported_at) VALUES (?,?,?,'Customer-Reported',?,datetime('now'))")
      .run(newCode(), from!.id, shop!.id, amount);
    back(page, "Thank you! Your purchase is recorded. The shopkeeper will confirm it.");
  }
  const ref = referralByCode(code);
  if (!ref) back(page, "This code is invalid.");
  if (ref!.to_shop !== shop!.id) back(page, "This code is not for this shop.");
  if (ref!.status !== "Pending") back(page, "A purchase is already recorded for this code.");
  if (new Date(ref!.expires_at + "Z") < new Date()) back(page, "This code has expired.");
  if (amount !== null && (!Number.isInteger(amount) || amount < 0 || amount > 10_000_000)) back(page, "Enter a valid amount (numbers only).");
  // status guard in WHERE makes double-submits a no-op
  db.prepare("UPDATE referrals SET status='Customer-Reported', amount=?, reported_at=datetime('now') WHERE id=? AND status='Pending'")
    .run(amount, ref!.id);
  back(page, "Thank you! Your purchase is recorded. The shopkeeper will confirm it.");
}

// Receiving shopkeeper confirms or disputes a customer report.
export async function decide(fd: FormData) {
  const slug = String(fd.get("shop"));
  const decision = fd.get("decision") === "confirm" ? "Both-Confirmed" : "Disputed";
  const shop = await requireShop(slug);
  const ref = referralByCode(String(fd.get("code")));
  const page = `/dashboard/${slug}`;
  if (!shop || !ref || ref.to_shop !== shop.id) back(page, "This record is not for your shop.");
  if (ref!.status !== "Customer-Reported") back(page, "This record has already been decided.");
  db.prepare("UPDATE referrals SET status=?, decided_at=datetime('now') WHERE id=? AND status='Customer-Reported'").run(decision, ref!.id);
  back(page, decision === "Both-Confirmed" ? "Sale confirmed" : "Sale disputed.");
}

const str = (fd: FormData, k: string, max = 120) => String(fd.get(k) ?? "").trim().slice(0, max);

// Only admin adds shops and sets the shopkeeper's login (phone + PIN). Starts unverified.
export async function registerShop(fd: FormData) {
  await requireAdmin();
  const page = "/admin?tab=add";
  const name = str(fd, "name", 60);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const cat = Number(fd.get("category"));
  const phone = str(fd, "phone", 20);
  const email = str(fd, "email", 120).toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!name || !slug) back(page, "Enter a shop name (English letters).");
  if (shopBySlug(slug)) back(page, "A shop with this name already exists.");
  if (!db.prepare("SELECT 1 FROM categories WHERE id=?").get(cat)) back(page, "Choose a category.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) back(page, "Enter a valid email for the shopkeeper's login.");
  if (db.prepare("SELECT 1 FROM shops WHERE email=?").get(email)) back(page, "This email already has a shop.");
  if (password.length < 6 || password.length > 72) back(page, "Password must be at least 6 characters.");
  if (phone && digits(phone).length < 10) back(page, "Enter a valid phone number, or leave it empty.");
  db.prepare("INSERT INTO shops (slug,name,category_id,area,phone,hours,map_url,about,verified,pin_hash,email) VALUES (?,?,?,?,?,?,?,?,0,?,?)").run(
    slug, name, cat, str(fd, "area"), phone, str(fd, "hours", 40),
    `https://maps.google.com/?q=${encodeURIComponent(name + " " + str(fd, "area") + " Haripur")}`, str(fd, "about", 300), hashPin(password), email);
  back(`/admin/shop/${slug}`, `Shop added. The shopkeeper logs in with ${email} and the password you set.`);
}

export async function updateShop(fd: FormData) {
  const shop = await requireShop(String(fd.get("shop")));
  if (!shop) back("/dashboard", "Shop not found.");
  const area = str(fd, "area");
  db.prepare("UPDATE shops SET area=?, phone=?, hours=?, about=?, map_url=? WHERE id=?").run(
    area, str(fd, "phone", 20), str(fd, "hours", 40), str(fd, "about", 300),
    str(fd, "map_url", 300) || `https://maps.google.com/?q=${encodeURIComponent(shop!.name + " " + area + " Haripur")}`, shop!.id);
  back(`/dashboard/${shop!.slug}?tab=profile`, "Details saved");
}

export async function addProduct(fd: FormData) {
  const shop = await requireShop(String(fd.get("shop")));
  const page = `/dashboard/${shop?.slug}?tab=products`;
  const name = str(fd, "name", 60);
  const price = Number(fd.get("price"));
  if (!shop) back("/dashboard", "Shop not found.");
  if (!name || !Number.isInteger(price) || price < 0 || price > 10_000_000) back(page, "Enter a name and a valid price.");
  db.prepare("INSERT INTO products (shop_id,name,price) VALUES (?,?,?)").run(shop!.id, name, price);
  back(page, "Price added");
}

export async function deleteProduct(fd: FormData) {
  const shop = await requireShop(String(fd.get("shop")));
  if (!shop) back("/dashboard", "Shop not found.");
  db.prepare("DELETE FROM products WHERE id=? AND shop_id=?").run(Number(fd.get("id")), shop!.id);
  back(`/dashboard/${shop!.slug}?tab=products`, "Removed");
}

// shortcut: partnership is added instantly; blueprint wants request -> accept, add when login exists
export async function togglePartner(fd: FormData) {
  const shop = await requireShop(String(fd.get("shop")));
  const other = shopBySlug(String(fd.get("other")));
  if (!shop || !other || shop.id === other.id) back("/dashboard", "Invalid shop.");
  const [a, b] = [Math.min(shop!.id, other!.id), Math.max(shop!.id, other!.id)];
  const page = `/dashboard/${shop!.slug}?tab=partners`;
  if (fd.get("op") === "remove") {
    db.prepare("DELETE FROM partnerships WHERE a=? AND b=?").run(a, b);
    back(page, `${other!.name} removed from your partners.`);
  }
  db.prepare("INSERT OR IGNORE INTO partnerships (a,b) VALUES (?,?)").run(a, b);
  back(page, `${other!.name} is now your partner`);
}

// Customer posts the review they wrote/edited. Never auto-published elsewhere.
export async function addReview(fd: FormData) {
  const shop = shopBySlug(String(fd.get("shop")));
  const page = `/s/${shop?.slug}?tab=review`;
  // Stars come from the answers, worked out here so the client can't send its own rating.
  const ans = cleanAnswers(Object.fromEntries(fd));
  const rating = ratingFrom(ans);
  if (!shop) back("/", "Shop not found.");
  if (!rating) back(page, "Answer at least one question.");
  const text = str(fd, "text", 600) || summaryFrom(ans);
  db.prepare("INSERT INTO reviews (shop_id,name,rating,text) VALUES (?,?,?,?)").run(shop!.id, str(fd, "name", 40) || "Customer", rating, text);
  back(`/s/${shop!.slug}?tab=info`, "Thank you! Your review is posted.");
}

// ---- Admin ----
// shortcut: no audit log of admin actions yet, add before pilot
export async function adminAction(fd: FormData) {
  await requireAdmin();
  const op = String(fd.get("op"));
  const id = Number(fd.get("id"));
  if (op === "verify") db.prepare("UPDATE shops SET verified = 1 - verified WHERE id=?").run(id);
  else if (op === "review") db.prepare("UPDATE reviews SET hidden = 1 - hidden WHERE id=?").run(id);
  else if (op === "Verified" || op === "Rejected")
    db.prepare("UPDATE referrals SET status=?, decided_at=datetime('now') WHERE id=? AND status IN ('Disputed','Both-Confirmed','Customer-Reported')").run(op, id);
  const to = String(fd.get("back") ?? "");
  back(to.startsWith("/admin/") ? to : `/admin?tab=${fd.get("tab") ?? "shops"}`, "Updated");
}

export async function addOffer(fd: FormData) {
  const slug = String(fd.get("shop"));
  const shop = await requireShop(slug);
  const page = `/dashboard/${slug}?tab=offers`;
  const title = String(fd.get("title") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const discount = Number(fd.get("discount"));
  const starts = String(fd.get("starts"));
  const expires = String(fd.get("expires"));
  const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
  if (!shop) back("/dashboard", "Shop not found.");
  if (!title || title.length > 80) back(page, "Enter an offer name (up to 80 characters).");
  if (!Number.isInteger(discount) || discount < 1 || discount > 90) back(page, "Discount must be between 1 and 90%.");
  if (!isDate(starts) || !isDate(expires) || expires < starts) back(page, "End date must be after the start date.");
  db.prepare("INSERT INTO offers (shop_id,title,discount,description,starts,expires) VALUES (?,?,?,?,?,?)")
    .run(shop!.id, title, discount, description.slice(0, 300), starts, expires);
  back(page, "Offer added");
}
