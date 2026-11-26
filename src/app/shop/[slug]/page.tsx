import Link from "next/link";
import { Icon, CatIcon } from "@/components/Icon";
import { notFound } from "next/navigation";
import { shopBySlug, activeOffers, reviews, partners, isPartner, referralByCode } from "@/lib/db";
import { getReferral, reportPurchase } from "@/lib/actions";
import { Flash, Stars } from "@/components/ui";

export const dynamic = "force-dynamic";

type SP = Promise<{ ref?: string; code?: string; msg?: string }>;

export default async function ShopProfile({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  const { ref, code, msg } = await searchParams;
  const shop = shopBySlug(slug);
  if (!shop) notFound();
  const from = ref ? shopBySlug(ref) : undefined;
  const referable = from && isPartner(from.id, shop.id);
  const offers = activeOffers(shop.id);
  const revs = reviews(shop.id);
  const avg = revs.length ? Math.round(revs.reduce((a, r) => a + r.rating, 0) / revs.length) : 0;

  return (
    <>
      {from && <Link href={`/s/${from.slug}?tab=partners`} className="inline-block mt-1 text-sm font-bold text-truck inline-flex items-center gap-1"><Icon name="left" className="w-4 h-4" /> {from.name}&apos;s partner list</Link>}
      <Flash msg={msg} />

      <section className="card p-5 mt-3">
        <div className="flex items-start gap-4">
          <span className="grid place-items-center w-16 h-16 shrink-0 rounded-xl bg-paper2 border-2 border-ink" aria-hidden><CatIcon id={shop.category_id} className="w-8 h-8" /></span>
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-3xl leading-tight">{shop.name}</h1>
            <p className="text-muted">{shop.cat}</p>
            {shop.verified ? <span className="stamp text-truck mt-1">Verified</span> : null}
          </div>
        </div>
        <p className="mt-4">{shop.about}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-muted">Location</dt><dd className="font-bold">{shop.area}, Haripur</dd></div>
          <div><dt className="text-muted">Hours</dt><dd className="font-bold">{shop.hours}</dd></div>
        </dl>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={shop.map_url} target="_blank" rel="noreferrer" className="btn btn-ghost"><Icon name="pin" /> Map</a>
          <a href={`tel:${shop.phone}`} className="btn btn-ghost"><Icon name="phone" /> {shop.phone}</a>
        </div>
      </section>

      {/* Referral slip */}
      {code ? (
        <section className="parchi p-5 mt-6 text-center">
          <p className="text-sm text-muted">Referral code from {referralByCode(code)?.from_name ?? "your shop"}</p>
          <p className="font-display font-extrabold text-4xl tracking-widest my-2 select-all">{code}</p>
          <p className="text-sm">Show this code at {shop.name}. After your purchase, fill in the form below.</p>
          <p className="text-xs text-muted mt-1">Valid for 7 days. Works once.</p>
        </section>
      ) : referable ? (
        <form action={getReferral} className="mt-6">
          <input type="hidden" name="from" value={from!.slug} />
          <input type="hidden" name="to" value={shop.slug} />
          <button className="btn w-full text-lg"><Icon name="ticket" /> Get referral code</button>
          <p className="text-xs text-muted text-center mt-2">{from!.name} sent you here</p>
        </form>
      ) : null}

      <h2 className="font-display font-extrabold text-2xl mt-8 mb-3">Offers</h2>
      <div className="grid gap-3">
        {offers.map((o) => (
          <div key={o.id} className="card p-4 flex items-center gap-4">
            <span className="font-display font-extrabold text-3xl text-truck w-20 shrink-0">{o.discount}%</span>
            <div className="min-w-0">
              <p className="font-bold">{o.title}</p>
              <p className="text-sm text-muted">{o.description}</p>
              <p className="text-xs text-muted mt-1">Last day: {o.expires}</p>
            </div>
          </div>
        ))}
        {offers.length === 0 && <p className="text-muted">No offers right now.</p>}
      </div>

      <h2 className="font-display font-extrabold text-2xl mt-8 mb-3">Made a purchase? Tell us</h2>
      <form action={reportPurchase} className="card p-5 grid gap-3">
        <input type="hidden" name="shop" value={shop.slug} />
        <label className="grid gap-1 font-bold">Which shop sent you?
          <select name="from" defaultValue={from?.slug ?? ""} className="input">
            <option value="">Choose a shop</option>
            {partners(shop.id).map((p) => <option key={p.id} value={p.slug}>{p.name}</option>)}
          </select>
        </label>
        <details open={!!code} className="text-sm">
          <summary className="cursor-pointer font-bold text-truck">Have a referral code? (optional)</summary>
          <input name="code" defaultValue={code ?? ""} placeholder="BL-XXXXXX" className="input uppercase tracking-widest mt-2" autoComplete="off" />
          <p className="text-xs text-muted mt-1">If you enter a code it is used; otherwise the shop chosen above.</p>
        </details>
        <label className="grid gap-1 font-bold">How much did you spend? <span className="font-normal text-sm text-muted">(optional, Rs)</span>
          <input name="amount" type="number" inputMode="numeric" min={0} placeholder="e.g. 2500" className="input" />
        </label>
        <button className="btn"><Icon name="check" /> Yes, I bought something</button>
        <p className="text-xs text-muted">No receipt needed. The shopkeeper will confirm later. Only this shop can see your amount.</p>
      </form>

      <h2 className="font-display font-extrabold text-2xl mt-8 mb-3">Reviews {revs.length > 0 && <Stars n={avg} />}</h2>
      <div className="grid gap-3">
        {revs.map((r, i) => (
          <div key={i} className="border-b-2 border-dashed border-rule pb-3">
            <p className="font-bold">{r.name} <Stars n={r.rating} /></p>
            <p className="text-muted">{r.text}</p>
          </div>
        ))}
        {revs.length === 0 && <p className="text-muted">No reviews yet.</p>}
      </div>

      <h2 className="font-display font-extrabold text-xl mt-8 mb-2">Partner shops</h2>
      <div className="flex flex-wrap gap-2">
        {partners(shop.id).map((p) => (
          <Link key={p.id} href={`/shop/${p.slug}`} className="px-3 py-2 rounded-full border-2 border-ink bg-[#fffaf0] text-sm font-bold inline-flex items-center gap-1.5"><CatIcon id={p.category_id} className="w-4 h-4" /> {p.name}</Link>
        ))}
      </div>
    </>
  );
}
