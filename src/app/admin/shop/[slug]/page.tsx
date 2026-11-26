import Link from "next/link";
import { Icon, CatIcon } from "@/components/Icon";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db, shopBySlug, products, partners, allOffers, referralsFor, stats } from "@/lib/db";
import { adminAction } from "@/lib/actions";
import { Flash, Stamp, Stars } from "@/components/ui";

export const dynamic = "force-dynamic";

const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="font-display font-extrabold text-2xl mt-8 mb-3">{children}</h2>;

// Admin's full view of one shop: details, price list, partners, offers, reviews (incl. hidden), referrals with amounts.
export default async function AdminShop({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { slug } = await params;
  await requireAdmin();
  const { msg } = await searchParams;
  const shop = shopBySlug(slug);
  if (!shop) notFound();
  const s = stats(shop.id);
  const prods = products(shop.id);
  const today = new Date().toISOString().slice(0, 10);
  const revs = db.prepare("SELECT * FROM reviews WHERE shop_id=? ORDER BY id DESC").all(shop.id) as { id: number; name: string; rating: number; text: string; hidden: number }[];
  const refs = referralsFor(shop.id);

  return (
    <>
      <Link href="/admin?tab=shops" className="inline-block mt-1 text-sm font-bold text-truck inline-flex items-center gap-1"><Icon name="left" className="w-4 h-4" /> All shops</Link>
      <Flash msg={msg} />
      <section className="card p-5 mt-3">
        <div className="flex items-start gap-4 flex-wrap">
          <span className="grid place-items-center w-16 h-16 shrink-0 rounded-xl bg-paper2 border-2 border-ink" aria-hidden><CatIcon id={shop.category_id} className="w-8 h-8" /></span>
          <div className="flex-1 min-w-48">
            <h1 className="font-display font-extrabold text-3xl leading-tight">{shop.name}</h1>
            <p className="text-muted">{shop.cat}</p>
            {shop.verified ? <span className="stamp text-truck mt-1">Verified</span> : <span className="stamp text-chilli mt-1">Pending</span>}
          </div>
          <form action={adminAction}>
            <input type="hidden" name="op" value="verify" /><input type="hidden" name="id" value={shop.id} /><input type="hidden" name="back" value={`/admin/shop/${shop.slug}`} />
            <button className={`btn min-h-10 px-4 text-sm ${shop.verified ? "btn-ghost" : ""}`}>{shop.verified ? "Un-verify" : "Verify"}</button>
          </form>
        </div>
        <dl className="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
          <div><dt className="text-muted">Address</dt><dd className="font-bold">{shop.area}, Haripur</dd></div>
          <div><dt className="text-muted">Login email</dt><dd className="font-bold break-all">{shop.email ?? "Not set"}</dd></div>
          <div><dt className="text-muted">Phone</dt><dd className="font-bold"><a href={`tel:${shop.phone}`}>{shop.phone || "Not set"}</a></dd></div>
          <div><dt className="text-muted">Hours</dt><dd className="font-bold">{shop.hours || "Not set"}</dd></div>
          <div><dt className="text-muted">Map</dt><dd className="font-bold"><a href={shop.map_url} target="_blank" rel="noreferrer" className="underline">Open Google Maps</a></dd></div>
          <div className="sm:col-span-2"><dt className="text-muted">About</dt><dd>{shop.about || "Not set"}</dd></div>
        </dl>
        <div className="flex gap-2 mt-4 flex-wrap">
          <Link href={`/s/${shop.slug}`} className="btn btn-ghost min-h-10 text-sm">Customer page</Link>
          <Link href={`/dashboard/${shop.slug}`} className="btn btn-ghost min-h-10 text-sm">Shop portal</Link>
        </div>
      </section>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
        {([["Sent", s.sent], ["Received", s.received], ["Confirmed", s.confirmed], ["Pending", s.pending]] as const).map(([l, v]) => (
          <div key={l} className="card p-3"><p className="font-display font-extrabold text-3xl">{v ?? 0}</p><p className="text-sm font-bold">{l}</p></div>
        ))}
      </section>

      <H2>Products / Price list ({prods.length})</H2>
      <ul className="card ledger">
        {prods.map((p) => (
          <li key={p.id} className="flex justify-between gap-3 px-4 py-2 border-b-2 border-dashed border-rule last:border-0">
            <span>{p.name}</span><span className="font-bold font-mono">Rs {p.price.toLocaleString()}</span>
          </li>
        ))}
        {prods.length === 0 && <li className="p-4 text-muted">No products.</li>}
      </ul>

      <H2>Partners</H2>
      <div className="flex flex-wrap gap-2">
        {partners(shop.id).map((p) => (
          <Link key={p.id} href={`/admin/shop/${p.slug}`} className="px-3 py-2 rounded-full border-2 border-ink bg-[#fffaf0] text-sm font-bold inline-flex items-center gap-1.5"><CatIcon id={p.category_id} className="w-4 h-4" /> {p.name}</Link>
        ))}
      </div>

      <H2>Offers</H2>
      <div className="grid gap-2">
        {allOffers(shop.id).map((o) => {
          const live = o.starts <= today && today <= o.expires;
          return (
            <div key={o.id} className="card p-3 flex items-center gap-3">
              <span className="font-display font-extrabold text-xl text-truck w-14">{o.discount}%</span>
              <span className="flex-1"><b>{o.title}</b> <span className="text-xs text-muted">{o.starts} to {o.expires}</span></span>
              <span className={`stamp ${live ? "text-truck" : "text-muted"}`}>{live ? "Live" : "Off"}</span>
            </div>
          );
        })}
      </div>

      <H2>Referrals</H2>
      <ul className="card divide-y-2 divide-dashed divide-rule">
        {refs.map((r) => (
          <li key={r.id} className="p-3 flex items-start justify-between gap-3">
            <div>
              <p className="font-bold">{r.from_name} <span className="font-normal text-muted">to</span> {r.to_name}</p>
              <p className="text-xs text-muted font-mono">{r.code} · {r.created_at.slice(0, 16)}{r.amount != null && ` · Rs ${r.amount.toLocaleString()}`}</p>
            </div>
            <Stamp status={r.status} />
          </li>
        ))}
        {refs.length === 0 && <li className="p-4 text-muted">No referrals.</li>}
      </ul>

      <H2>Reviews</H2>
      <ul className="card divide-y-2 divide-dashed divide-rule">
        {revs.map((r) => (
          <li key={r.id} className={`p-3 ${r.hidden ? "opacity-50" : ""}`}>
            <p className="font-bold">{r.name} <Stars n={r.rating} /> {r.hidden ? <span className="stamp text-chilli">Hidden</span> : null}</p>
            <p className="text-sm text-muted">{r.text}</p>
          </li>
        ))}
        {revs.length === 0 && <li className="p-4 text-muted">No reviews.</li>}
      </ul>
    </>
  );
}
