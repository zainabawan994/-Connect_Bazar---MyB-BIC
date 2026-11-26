import { notFound } from "next/navigation";
import { Icon, CatIcon } from "@/components/Icon";
import { shopBySlug, partners, activeOffers, products, reviews } from "@/lib/db";
import { ShopCard, Tabs, Flash, Stars } from "@/components/ui";
import ReviewTool from "@/components/ReviewTool";

export const dynamic = "force-dynamic";

// What a customer sees after scanning a shop's QR: Info · Review · Partners. Scanning alone records nothing.
export default async function QrLanding({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string; msg?: string }> }) {
  const { slug } = await params;
  const { tab = "info", msg } = await searchParams;
  const shop = shopBySlug(slug);
  if (!shop) notFound();
  const list = partners(shop.id);
  const revs = reviews(shop.id);
  const avg = revs.length ? Math.round(revs.reduce((a, r) => a + r.rating, 0) / revs.length) : 0;

  return (
    <>
      <section className="card p-5 mt-2 bg-truck text-paper">
        <p className="text-sm opacity-80">Welcome</p>
        <h1 className="font-display font-extrabold text-3xl leading-tight">{shop.name}</h1>
        <p className="opacity-90">{shop.cat} · {shop.area}, Haripur {revs.length > 0 && <> · <Stars n={avg} /></>}</p>
        {shop.verified ? <span className="stamp mt-2 text-paper">Verified</span> : null}
      </section>
      {/* customers on phones rarely open a menu, so keep the 3 sections visible there */}
      <div className="lg:hidden"><Tabs base={`/s/${shop.slug}`} active={tab} tabs={[["info", "Shop", "store"], ["review", "Write a review", "pen"], ["partners", `Partners (${list.length})`, "users"]]} /></div>
      <Flash msg={msg} />

      {tab === "info" && (
        <div className="grid gap-6 mt-2">
          <section className="card p-5">
            <p>{shop.about}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-muted">Location</dt><dd className="font-bold">{shop.area}</dd></div>
              <div><dt className="text-muted">Hours</dt><dd className="font-bold">{shop.hours}</dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={shop.map_url} target="_blank" rel="noreferrer" className="btn btn-ghost"><Icon name="pin" /> Map</a>
              <a href={`tel:${shop.phone}`} className="btn btn-ghost"><Icon name="phone" /> {shop.phone}</a>
            </div>
          </section>

          {activeOffers(shop.id).map((o) => (
            <div key={o.id} className="card p-4 flex items-center gap-4">
              <span className="font-display font-extrabold text-3xl w-20 shrink-0 text-truck">{o.discount}%</span>
              <div><p className="font-bold">{o.title}</p><p className="text-sm">{o.description} Until {o.expires}.</p></div>
            </div>
          ))}

          <section>
            <h2 className="font-display font-extrabold text-2xl mb-3">Price list</h2>
            <ul className="card ledger">
              {products(shop.id).map((p) => (
                <li key={p.id} className="flex justify-between gap-3 px-4 py-2 border-b-2 border-dashed border-rule last:border-0">
                  <span>{p.name}</span><span className="font-bold font-mono">Rs {p.price.toLocaleString()}</span>
                </li>
              ))}
              {products(shop.id).length === 0 && <li className="p-4 text-muted">No price list yet.</li>}
            </ul>
          </section>

          <section>
            <h2 className="font-display font-extrabold text-2xl mb-3">Reviews</h2>
            {revs.map((r, i) => (
              <div key={i} className="border-b-2 border-dashed border-rule py-3">
                <p className="font-bold">{r.name} <Stars n={r.rating} /></p><p className="text-muted">{r.text}</p>
              </div>
            ))}
            {revs.length === 0 && <p className="text-muted">Be the first to write a review!</p>}
          </section>
        </div>
      )}

      {tab === "review" && <div className="mt-2"><ReviewTool shop={shop.name} slug={shop.slug} /></div>}

      {tab === "partners" && (
        <>
          <p className="mt-2 mb-4">{shop.name} recommends these shops. Pick a shop and get a <b>referral code</b> for a discount there.</p>
          <div className="grid gap-4">
            {list.map((p) => {
              const best = activeOffers(p.id)[0];
              return (
                <div key={p.id} className="relative">
                  <ShopCard shop={p} href={`/shop/${p.slug}?ref=${shop.slug}`} cta="View" />
                  {best && <span className="absolute -top-3 right-4 stamp bg-ink text-paper border-ink">{best.discount}% OFF</span>}
                </div>
              );
            })}
            {list.length === 0 && <p className="text-muted">This shop has no partner shops yet.</p>}
          </div>
        </>
      )}
    </>
  );
}
