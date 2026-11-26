import Link from "next/link";
import { Icon, CatIcon } from "@/components/Icon";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { shops, stats, referralsFor, partners, allOffers, products } from "@/lib/db";
import { decide, addOffer, updateShop, addProduct, deleteProduct, togglePartner } from "@/lib/actions";
import { requireShop } from "@/lib/auth";
import { Flash, Stamp, Tabs } from "@/components/ui";

export const dynamic = "force-dynamic";

const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="font-display font-extrabold text-2xl mt-6 mb-3">{children}</h2>;

export default async function Dashboard({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ msg?: string; tab?: string }> }) {
  const { slug } = await params;
  const { msg, tab = "overview" } = await searchParams;
  const shop = await requireShop(slug);
  const today = new Date().toISOString().slice(0, 10);
  const mine = partners(shop.id);

  return (
    <>
      <div className="flex items-center justify-between gap-3 mt-2">
        <div>
          <p className="text-sm text-muted">Shop portal {shop.verified ? <span className="stamp text-truck ml-1">Verified</span> : <span className="stamp text-muted ml-1">Verification pending</span>}</p>
          <h1 className="font-display font-extrabold text-3xl leading-tight">{shop.name}</h1>
        </div>
      </div>
      <Flash msg={msg} />

      {tab === "overview" && <Overview shopId={shop.id} slug={shop.slug} />}

      {tab === "profile" && (
        <form action={updateShop} className="card p-5 mt-2 grid gap-3">
          <input type="hidden" name="shop" value={shop.slug} />
          <label className="grid gap-1 font-bold">Location / Bazaar<input name="area" defaultValue={shop.area} required className="input" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 font-bold">Phone<input name="phone" type="tel" defaultValue={shop.phone} className="input" /></label>
            <label className="grid gap-1 font-bold">Hours<input name="hours" defaultValue={shop.hours} className="input" /></label>
          </div>
          <label className="grid gap-1 font-bold">Google Maps link<input name="map_url" type="url" defaultValue={shop.map_url} className="input" /></label>
          <label className="grid gap-1 font-bold">About the shop<textarea name="about" defaultValue={shop.about} maxLength={300} rows={3} className="input py-2" /></label>
          <button className="btn">Save</button>
        </form>
      )}

      {tab === "products" && (
        <>
          <ul className="card ledger mt-2">
            {products(shop.id).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-2 border-b-2 border-dashed border-rule last:border-0">
                <span className="flex-1">{p.name}</span><span className="font-bold font-mono">Rs {p.price.toLocaleString()}</span>
                <form action={deleteProduct}><input type="hidden" name="shop" value={shop.slug} /><input type="hidden" name="id" value={p.id} />
                  <button aria-label={`Remove ${p.name}`} className="grid place-items-center w-9 h-9 rounded-full border-2 border-ink"><Icon name="x" className="w-4 h-4" /></button></form>
              </li>
            ))}
            {products(shop.id).length === 0 && <li className="p-4 text-muted">No prices yet.</li>}
          </ul>
          <form action={addProduct} className="card p-5 mt-4 grid gap-3">
            <h3 className="font-display font-extrabold text-xl">New price</h3>
            <input type="hidden" name="shop" value={shop.slug} />
            <div className="grid grid-cols-[1fr_8rem] gap-3">
              <label className="grid gap-1 font-bold">Item name<input name="name" required maxLength={60} placeholder="Peshawari chappal" className="input" /></label>
              <label className="grid gap-1 font-bold">Price (Rs)<input name="price" type="number" inputMode="numeric" required min={0} className="input" /></label>
            </div>
            <button className="btn">Add</button>
          </form>
        </>
      )}

      {tab === "partners" && (
        <>
          <p className="text-muted mt-2">Partner shops appear on your QR page. Your customers can get a referral code for them there.</p>
          <H2>My partners</H2>
          <ul className="card divide-y-2 divide-dashed divide-rule">
            {mine.map((p) => (
              <li key={p.id} className="p-3 flex items-center gap-3">
                <CatIcon id={p.category_id} className="w-6 h-6" />
                <span className="flex-1"><span className="font-bold block">{p.name}</span><span className="text-xs text-muted">{p.cat} · {p.area}</span></span>
                <PartnerBtn shop={shop.slug} other={p.slug} op="remove" />
              </li>
            ))}
            {mine.length === 0 && <li className="p-4 text-muted">No partners yet. Add some below.</li>}
          </ul>
          <H2>Other shops in the bazaar</H2>
          <ul className="card divide-y-2 divide-dashed divide-rule">
            {shops().filter((s) => s.id !== shop.id && !mine.some((m) => m.id === s.id)).map((p) => (
              <li key={p.id} className="p-3 flex items-center gap-3">
                <CatIcon id={p.category_id} className="w-6 h-6" />
                <span className="flex-1"><span className="font-bold block">{p.name}</span><span className="text-xs text-muted">{p.cat} · {p.area}</span></span>
                <PartnerBtn shop={shop.slug} other={p.slug} op="add" />
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === "offers" && (
        <>
          <div className="grid gap-3 mt-2">
            {allOffers(shop.id).map((o) => {
              const live = o.starts <= today && today <= o.expires;
              return (
                <div key={o.id} className={`card p-4 flex items-center gap-4 ${live ? "" : "opacity-60"}`}>
                  <span className="font-display font-extrabold text-2xl text-truck w-16 shrink-0">{o.discount}%</span>
                  <div className="flex-1 min-w-0"><p className="font-bold">{o.title}</p><p className="text-xs text-muted">{o.starts} to {o.expires}</p></div>
                  <span className={`stamp ${live ? "text-truck" : "text-muted"}`}>{live ? "Live" : o.expires < today ? "Expired" : "Soon"}</span>
                </div>
              );
            })}
          </div>
          <form action={addOffer} className="card p-5 mt-4 grid gap-3">
            <h3 className="font-display font-extrabold text-xl">New offer</h3>
            <input type="hidden" name="shop" value={shop.slug} />
            <label className="grid gap-1 font-bold">Offer name<input name="title" required maxLength={80} placeholder="Eid sale" className="input" /></label>
            <label className="grid gap-1 font-bold">Discount %<input name="discount" type="number" required min={1} max={90} placeholder="15" className="input" /></label>
            <label className="grid gap-1 font-bold">Details<input name="description" maxLength={300} placeholder="On all kurtas" className="input" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 font-bold">Starts<input name="starts" type="date" required defaultValue={today} className="input" /></label>
              <label className="grid gap-1 font-bold">Ends<input name="expires" type="date" required className="input" /></label>
            </div>
            <button className="btn">Add offer</button>
          </form>
        </>
      )}

      {tab === "qr" && <Qr slug={shop.slug} name={shop.name} />}
    </>
  );
}

function PartnerBtn({ shop, other, op }: { shop: string; other: string; op: "add" | "remove" }) {
  return (
    <form action={togglePartner}>
      <input type="hidden" name="shop" value={shop} /><input type="hidden" name="other" value={other} /><input type="hidden" name="op" value={op} />
      <button className={`btn min-h-10 px-4 text-sm ${op === "add" ? "" : "btn-ghost"}`}>{op === "add" ? <><Icon name="plus" className="w-4 h-4" /> Partner</> : "Remove"}</button>
    </form>
  );
}

async function Qr({ slug, name }: { slug: string; name: string }) {
  const h = await headers();
  const url = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/s/${slug}`;
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 480, color: { dark: "#1f1a14", light: "#fffaf0" } });
  return (
    <div className="card p-6 mt-2 text-center max-w-sm mx-auto">
      <div className="h-2 bg-truck -mx-6 -mt-6 mb-4 rounded-t-xl" />
      <p className="font-display font-extrabold text-2xl">{name}</p>
      <p className="text-truck">Scan for offers</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt={`QR code for ${name}`} className="mx-auto w-60 h-60 my-3" />
      <p className="text-sm font-bold">Scan to see offers, reviews and partner shops</p>
      <p className="text-xs text-muted break-all mt-1">{url}</p>
      <div className="flex gap-2 justify-center mt-4">
        <a href={qr} download={`${slug}-qr.png`} className="btn"><Icon name="download" /> Download</a>
        <Link href={`/s/${slug}`} className="btn btn-ghost">Preview</Link>
      </div>
    </div>
  );
}

function Overview({ shopId, slug }: { shopId: number; slug: string }) {
  const s = stats(shopId);
  const refs = referralsFor(shopId);
  const tiles = [
    ["Sent", s.sent ?? 0, "right"],
    ["Received", s.received ?? 0, "left"],
    ["Confirmed sales", s.confirmed ?? 0, "check"],
    ["To confirm", s.pending ?? 0, "eye"],
  ] as const;
  return (
    <>
      <section className="grid grid-cols-2 gap-3 mt-2" aria-label="Summary">
        {tiles.map(([en, n, icon], i) => (
          <div key={en} className={`card p-4 ${i === 3 && n > 0 ? "bg-ink text-paper" : ""}`}>
            <div className="flex items-center justify-between"><p className="font-display font-extrabold text-4xl">{n}</p><Icon name={icon} className="w-6 h-6 opacity-50" /></div>
            <p className="font-bold text-sm">{en}</p>
          </div>
        ))}
      </section>
      <H2>Referral ledger</H2>
      <div className="card ledger overflow-hidden">
        {refs.length === 0 && <p className="p-4 text-muted">No referrals yet. Put your QR code on the counter.</p>}
        <ul>
          {refs.map((r) => {
            const incoming = r.to_shop === shopId;
            return (
              <li key={r.id} className="p-4 border-b-2 border-dashed border-rule last:border-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold flex items-center gap-1.5"><Icon name={incoming ? "left" : "right"} className="w-4 h-4 text-truck" />{incoming ? `From ${r.from_name}` : `Sent to ${r.to_name}`}</p>
                    <p className="text-xs text-muted font-mono">{r.code} · {r.created_at.slice(0, 16)}</p>
                    {/* sale amount is private to the receiving shop */}
                    {incoming && r.amount != null && <p className="text-sm mt-1">Rs {r.amount.toLocaleString()}</p>}
                  </div>
                  <Stamp status={r.status} />
                </div>
                {incoming && r.status === "Customer-Reported" && (
                  <form action={decide} className="flex gap-2 mt-3">
                    <input type="hidden" name="shop" value={slug} />
                    <input type="hidden" name="code" value={r.code} />
                    <button name="decision" value="confirm" className="btn flex-1"><Icon name="check" /> Confirm</button>
                    <button name="decision" value="dispute" className="btn btn-ghost flex-1"><Icon name="x" /> Dispute</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
