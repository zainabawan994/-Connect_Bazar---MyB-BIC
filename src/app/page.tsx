import Link from "next/link";
import { Icon, CatIcon } from "@/components/Icon";
import { categories, shops } from "@/lib/db";
import { ShopCard } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS = [
  ["qr", "Scan", "Customer scans a shop's QR code"],
  ["users", "Choose", "Sees a partner shop and its offer"],
  ["ticket", "Code", "Gets a referral code and visits"],
  ["check", "Record", "Purchase is logged in both shops' ledgers"],
] as const;

const PLANS = [
  { name: "Pilot", price: "Free", per: "for 1 month", note: "Try it with your neighbours", featured: false,
    items: ["Shop profile and price list", "Your own QR code", "Up to 5 partner shops", "Referral ledger", "Customer reviews"] },
  { name: "Growth", price: "Rs 1,000", per: "per month", note: "For shops that want more customers", featured: true,
    items: ["Everything in Pilot", "Unlimited partner shops", "Offers and discounts", "Weekly referral statements", "Featured in the bazaar directory"] },
  { name: "6 Months", price: "Rs 4,200", per: "for 6 months", note: "Save 30% compared to monthly", featured: false,
    items: ["Everything in Growth", "Pay once for 6 months", "Works out to Rs 700 a month", "Seasonal campaigns, like Eid sales", "Priority support"] },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  const catId = Number(cat) || undefined;
  const list = shops(catId);
  return (
    <>
      {/* breaks out of the narrow layout column for a wide hero */}
      <section className="pt-10 pb-16 grid lg:grid-cols-[1.15fr_1fr] gap-12 items-center">
        <div>
          <p className="font-mono text-xs sm:text-sm tracking-[0.25em] uppercase text-truck">
            For every bazaar · Haripur
          </p>
          <h1 className="font-display font-extrabold text-5xl sm:text-7xl leading-[0.95] tracking-tight mt-5">
            Shop local.<br />
            Grow <em className="text-truck font-semibold">together</em>.
          </h1>
          <p className="mt-6 text-lg text-muted max-w-xl leading-relaxed">
            Shopkeepers send each other customers every day, but nothing is recorded. With one QR code, BazaarLink logs the referral, the offer and the purchase
            in both shops' ledgers.
          </p>
        </div>

        {/* receipt-style demo slip */}
        <div className="relative max-w-md w-full mx-auto lg:mx-0 rotate-2">
          <span className="absolute -top-4 -left-3 z-10 -rotate-6 rounded-full bg-marigold text-ink font-mono text-sm font-bold px-3 py-1 border-2 border-ink">1 scan</span>
          <div className="bg-[#fffaf0] border-2 border-ink rounded-t-xl shadow-[6px_6px_0_var(--color-ink)] p-6 pb-10 [clip-path:polygon(0_0,100%_0,100%_100%,95%_97%,90%_100%,85%_97%,80%_100%,75%_97%,70%_100%,65%_97%,60%_100%,55%_97%,50%_100%,45%_97%,40%_100%,35%_97%,30%_100%,25%_97%,20%_100%,15%_97%,10%_100%,5%_97%,0_100%)]">
            <div className="flex justify-between font-mono text-xs tracking-[0.2em] uppercase text-muted">
              <span>Main Bazaar · Haripur</span><span>No. 214</span>
            </div>
            <hr className="border-dashed border-rule my-4" />
            <div className="flex items-center gap-3">
              <span className="grid place-items-center w-11 h-11 rounded-xl border-2 border-ink bg-paper2"><CatIcon id={1} className="w-5 h-5" /></span>
              <div><p className="text-xs text-muted">Referred by</p><p className="font-bold">Ali Garments</p></div>
              <Icon name="right" className="w-5 h-5 mx-auto text-truck" />
              <div className="text-right"><p className="text-xs text-muted">Bought at</p><p className="font-bold">Ahmed Shoes</p></div>
              <span className="grid place-items-center w-11 h-11 rounded-xl border-2 border-ink bg-paper2"><CatIcon id={2} className="w-5 h-5" /></span>
            </div>
            <div className="flex flex-wrap gap-2 mt-5">
              <span className="rounded-full bg-ink text-paper text-sm font-bold px-3 py-1.5">20% off joggers</span>
              <span className="rounded-full bg-ink text-paper text-sm font-bold px-3 py-1.5">Rs 3,500</span>
              <span className="rounded-md bg-truck text-paper font-mono text-sm px-2.5 py-1">BL-SD2RGR</span>
            </div>
            <hr className="border-dashed border-rule my-5" />
            <div className="flex items-end justify-between gap-4">
              <p className="font-display text-xl leading-snug">Customer bought,<br />shopkeeper confirmed.</p>
              <span className="stamp text-truck text-sm">Both-Confirmed</span>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t-2 border-ink pt-10">
        <ol className="grid sm:grid-cols-4 gap-6">
          {STEPS.map(([icon, title, text], i) => (
            <li key={title}>
              <p className="font-mono text-xs text-muted">0{i + 1}</p>
              <Icon name={icon} className="w-7 h-7 mt-2 text-truck" />
              <p className="font-display font-extrabold text-xl mt-2">{title}</p>
              <p className="text-muted text-sm">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16" aria-labelledby="plans">
        <p className="font-mono text-xs tracking-[0.25em] uppercase text-truck">Plans</p>
        <h2 id="plans" className="font-display font-extrabold text-3xl sm:text-4xl mt-1">Start free. Grow when it works.</h2>
        <div className="grid gap-5 mt-6 md:grid-cols-3 items-stretch">
          {PLANS.map((p) => (
            <div key={p.name} className={`card p-6 flex flex-col ${p.featured ? "bg-ink text-paper" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-display font-extrabold text-2xl">{p.name}</p>
                {p.featured && <span className="stamp text-paper">Most popular</span>}
              </div>
              <p className={`text-sm ${p.featured ? "opacity-70" : "text-muted"}`}>{p.note}</p>
              <p className="mt-5"><span className="font-display font-extrabold text-4xl">{p.price}</span> <span className={`text-sm ${p.featured ? "opacity-70" : "text-muted"}`}>{p.per}</span></p>
              <hr className={`border-dashed my-5 ${p.featured ? "border-paper/30" : "border-rule"}`} />
              <ul className="grid gap-2.5 text-sm">
                {p.items.map((it) => (
                  <li key={it} className="flex items-start gap-2"><Icon name="check" className={`w-4 h-4 mt-0.5 ${p.featured ? "text-paper" : "text-truck"}`} />{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] uppercase text-truck">Directory</p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl mt-1">Shops in the bazaar</h2>
        </div>
        <p className="text-sm text-muted">{list.length} shops</p>
      </div>
      <div className="flex flex-wrap gap-2" role="list">
        <Link href="/" className={`shrink-0 px-4 py-2 rounded-full border-2 border-ink font-bold text-sm ${!catId ? "bg-ink text-paper" : "bg-[#fffaf0]"}`}>All</Link>
        {categories().map((c) => (
          <Link key={c.id} href={`/?cat=${c.id}`} className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full border-2 border-ink font-bold text-sm ${catId === c.id ? "bg-ink text-paper" : "bg-[#fffaf0]"}`}>
            <CatIcon id={c.id} className="w-4 h-4" /> {c.name}
          </Link>
        ))}
      </div>
      <div className="grid gap-5 mt-6 sm:grid-cols-2 lg:grid-cols-3 pb-8">
        {list.map((s) => <ShopCard key={s.id} shop={s} href={`/shop/${s.slug}`} cta="View" />)}
        {list.length === 0 && <p className="text-muted">No shops in this category yet.</p>}
      </div>
      </section>
    </>
  );
}
