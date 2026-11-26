import Link from "next/link";
import { Icon, CatIcon } from "@/components/Icon";
import { db, shops, categories } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { adminAction, registerShop } from "@/lib/actions";
import { Flash, Stamp, Stars, Tabs } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string; msg?: string }> }) {
  await requireAdmin();
  const { tab = "overview", msg } = await searchParams;
  const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  const tiles = [
    ["Shops", n("SELECT COUNT(*) n FROM shops"), ""],
    ["To verify", n("SELECT COUNT(*) n FROM shops WHERE verified=0"), "bg-ink text-paper"],
    ["Partnerships", n("SELECT COUNT(*) n FROM partnerships"), ""],
    ["Referral codes", n("SELECT COUNT(*) n FROM referrals"), ""],
    ["Confirmed sales", n("SELECT COUNT(*) n FROM referrals WHERE status IN ('Both-Confirmed','Verified')"), ""],
    ["Disputes", n("SELECT COUNT(*) n FROM referrals WHERE status='Disputed'"), ""],
  ] as const;
  const refs = db.prepare(`SELECT r.*, f.name from_name, t.name to_name FROM referrals r JOIN shops f ON f.id=r.from_shop JOIN shops t ON t.id=r.to_shop ORDER BY (r.status='Disputed') DESC, r.id DESC`).all() as
    { id: number; code: string; status: string; amount: number | null; created_at: string; from_name: string; to_name: string }[];
  const revs = db.prepare("SELECT r.*, s.name shop FROM reviews r JOIN shops s ON s.id=r.shop_id ORDER BY r.id DESC").all() as
    { id: number; name: string; rating: number; text: string; hidden: number; shop: string }[];
  const Op = ({ op, id, label, ghost }: { op: string; id: number; label: string; ghost?: boolean }) => (
    <form action={adminAction}><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={id} /><input type="hidden" name="tab" value={tab} />
      <button className={`btn min-h-10 px-4 text-sm ${ghost ? "btn-ghost" : ""}`}>{label}</button></form>
  );

  return (
    <>
      <div className="card p-5 mt-2 bg-ink text-paper">
        <p className="text-sm opacity-70">BazaarLink</p>
        <h1 className="font-display font-extrabold text-3xl">Admin portal</h1>
      </div>
      <Flash msg={msg} />

      {tab === "add" && (
        <form action={registerShop} className="card p-5 mt-2 grid gap-3 max-w-2xl">
          <h2 className="font-display font-extrabold text-2xl">Add a shop</h2>
          <label className="grid gap-1 font-bold">Shop name<input name="name" required maxLength={60} placeholder="Bilal Bakers" className="input" /></label>
          <label className="grid gap-1 font-bold">Category
            <select name="category" required className="input">
              {categories().map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 font-bold">Location / Bazaar<input name="area" required placeholder="Main Bazaar" className="input" /></label>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="grid gap-1 font-bold">Phone<input name="phone" type="tel" placeholder="0300-0000000" className="input" /></label>
            <label className="grid gap-1 font-bold">Hours<input name="hours" placeholder="10am to 9pm" className="input" /></label>
          </div>
          <label className="grid gap-1 font-bold">About the shop<textarea name="about" maxLength={300} rows={3} className="input py-2" placeholder="What do they sell?" /></label>
          <fieldset className="border-2 border-dashed border-rule rounded-xl p-4 grid gap-3">
            <legend className="px-2 font-mono text-xs tracking-[0.2em] uppercase text-truck">Shopkeeper login</legend>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="grid gap-1 font-bold">Email<input name="email" type="email" required autoComplete="off" placeholder="owner@shop.com" className="input" /></label>
              <label className="grid gap-1 font-bold">Password<input name="password" type="text" required minLength={6} maxLength={72} autoComplete="new-password" placeholder="At least 6 characters" className="input" /></label>
            </div>
            <p className="text-xs text-muted">Give these to the shopkeeper. They use them on the Log in page.</p>
          </fieldset>
          <button className="btn"><Icon name="plus" /> Add shop</button>
        </form>
      )}

      {tab === "overview" && (
        <section className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-2">
          {tiles.map(([label, v, cls]) => (
            <div key={label} className={`card p-4 ${cls}`}><p className="font-display font-extrabold text-4xl">{v}</p><p className="font-bold text-sm">{label}</p></div>
          ))}
        </section>
      )}

      {tab === "shops" && (
        <ul className="card divide-y-2 divide-dashed divide-rule mt-2">
          {shops().map((s) => (
            <li key={s.id} className="p-3 flex items-center gap-3 flex-wrap">
              <CatIcon id={s.category_id} className="w-6 h-6" />
              <span className="flex-1 min-w-40">
                <Link href={`/admin/shop/${s.slug}`} className="font-bold block underline-offset-2 hover:underline">{s.name}</Link>
                <span className="text-xs text-muted">{s.cat} · {s.area} · {s.phone}</span>
              </span>
              <Link href={`/admin/shop/${s.slug}`} className="btn btn-ghost min-h-10 px-4 text-sm">Details <Icon name="right" className="w-4 h-4" /></Link>
              {s.verified ? <span className="stamp text-truck">Verified</span> : <span className="stamp text-chilli">Pending</span>}
              <Op op="verify" id={s.id} label={s.verified ? "Un-verify" : "Verify"} ghost={!!s.verified} />
            </li>
          ))}
        </ul>
      )}

      {tab === "referrals" && (
        <ul className="card ledger divide-y-2 divide-dashed divide-rule mt-2">
          {refs.map((r) => (
            <li key={r.id} className="p-3">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-bold">{r.from_name} <span className="font-normal text-muted">to</span> {r.to_name}</p>
                  <p className="text-xs text-muted font-mono">{r.code} · {r.created_at.slice(0, 16)}{r.amount != null && ` · Rs ${r.amount.toLocaleString()}`}</p></div>
                <Stamp status={r.status} />
              </div>
              {["Disputed", "Both-Confirmed", "Customer-Reported"].includes(r.status) && (
                <div className="flex gap-2 mt-2"><Op op="Verified" id={r.id} label="Verify sale" /><Op op="Rejected" id={r.id} label="Reject" ghost /></div>
              )}
            </li>
          ))}
          {refs.length === 0 && <li className="p-4 text-muted">No referrals yet.</li>}
        </ul>
      )}

      {tab === "reviews" && (
        <ul className="card divide-y-2 divide-dashed divide-rule mt-2">
          {revs.map((r) => (
            <li key={r.id} className={`p-3 flex items-start gap-3 ${r.hidden ? "opacity-50" : ""}`}>
              <div className="flex-1"><p className="font-bold">{r.name} <span className="font-normal text-muted">on</span> {r.shop} <Stars n={r.rating} /></p><p className="text-muted text-sm">{r.text}</p></div>
              <Op op="review" id={r.id} label={r.hidden ? "Show" : "Hide"} ghost={!r.hidden} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
