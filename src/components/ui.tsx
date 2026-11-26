import Link from "next/link";
import { Icon, CatIcon } from "@/components/Icon";
import type { Shop } from "@/lib/db";
import type { IconName } from "@/components/Icon";

export function Flash({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p role="status" className="my-4 px-4 py-3 rounded-xl border-2 border-ink bg-paper2 font-medium">{msg}</p>;
}

const STATUS: Record<string, { color: string; tip: string }> = {
  Pending: { color: "text-muted", tip: "Waiting" },
  "Customer-Reported": { color: "text-ink", tip: "Reported by customer" },
  "Both-Confirmed": { color: "text-truck", tip: "Confirmed by both" },
  Disputed: { color: "text-chilli", tip: "Disputed" },
  Verified: { color: "text-truck", tip: "Verified by admin" },
  Rejected: { color: "text-chilli", tip: "Rejected" },
};
export function Stamp({ status }: { status: string }) {
  const s = STATUS[status] ?? STATUS.Pending;
  return <span className={`stamp ${s.color}`} title={s.tip}>{status}</span>;
}

export function ShopCard({ shop, href, cta }: { shop: Shop; href: string; cta?: string }) {
  return (
    <Link href={href} className="card flex items-center gap-4 p-4 transition">
      <span className="grid place-items-center w-12 h-12 shrink-0 rounded-xl bg-paper2 border-2 border-ink" aria-hidden><CatIcon id={shop.category_id} className="w-6 h-6" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-display font-extrabold text-lg leading-tight">{shop.name}</span>
        <span className="block text-sm text-muted">{shop.cat} · {shop.area}</span>
      </span>
      {cta && <span className="text-sm font-bold text-truck whitespace-nowrap inline-flex items-center gap-1">{cta} <Icon name="right" className="w-4 h-4" /></span>}
    </Link>
  );
}

export const Stars = ({ n }: { n: number }) => (
  <span className="inline-flex align-[-2px] gap-0.5" role="img" aria-label={`${n} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" filled className={`w-4 h-4 ${i <= n ? "text-marigold" : "text-rule"}`} />)}</span>
);

// Tab bar driven by ?tab= so every tab is a real link (works without JS, shareable)
export function Tabs({ base, tabs, active }: { base: string; tabs: [string, string, IconName][]; active: string }) {
  return (
    <nav className="flex gap-2 overflow-x-auto -mx-4 px-4 py-2 sticky top-0 z-10 bg-paper" aria-label="Sections">
      {tabs.map(([key, label, icon]) => (
        <Link key={key} href={`${base}?tab=${key}`} aria-current={active === key ? "page" : undefined}
          className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full border-2 border-ink font-bold text-sm ${active === key ? "bg-ink text-paper" : "bg-[#fffaf0]"}`}>
          <Icon name={icon} className="w-4 h-4" />{label}
        </Link>
      ))}
    </nav>
  );
}
