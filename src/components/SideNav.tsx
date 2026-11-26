"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "./Icon";
import { logout } from "@/lib/actions";

type Item = { href: string; label: string; icon: IconName; active: boolean };

// Landing page keeps its top header; every other page gets the sidebar (main links + the current portal's sections).
export default function SideNav({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const tab = useSearchParams().get("tab");
  const [open, setOpen] = useState(false);

  if (path === "/")
    return (
      <>
        <div className="h-1 bg-truck" />
        <header className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-3">
          <Brand />
          <nav className="flex gap-1 text-sm font-bold whitespace-nowrap">
            <Link href="/login" className="btn min-h-10 px-5 text-sm"><Icon name="right" className="w-4 h-4" /> Log in</Link>
          </nav>
        </header>
        <main className="max-w-6xl mx-auto px-4 sm:px-8 pb-16">{children}</main>
      </>
    );

  const inPortal = path.startsWith("/dashboard") || path.startsWith("/admin");
  const main: Item[] = [
    { href: "/", label: "Home", icon: "store", active: path === "/" },
    ...(inPortal ? [] : [{ href: "/login", label: "Log in", icon: "right" as IconName, active: path === "/login" }]),
  ];

  const seg = path.split("/");
  const sections = (base: string, list: [string, string, IconName][], def: string) =>
    list.map(([key, label, icon]) => ({ href: `${base}?tab=${key}`, label, icon, active: (tab ?? def) === key }));
  let title = "";
  let sub: Item[] = [];
  if (seg[1] === "dashboard" && seg[2] && seg[2] !== "new") {
    title = "Shop portal";
    sub = sections(`/dashboard/${seg[2]}`, [["overview", "Ledger", "chart"], ["profile", "Details", "store"], ["products", "Price list", "tag"],
      ["partners", "Partners", "users"], ["offers", "Offers", "gift"], ["qr", "QR code", "qr"]], "overview");
  } else if (path === "/admin") {
    title = "Admin";
    sub = sections("/admin", [["overview", "Overview", "chart"], ["shops", "Shops", "store"], ["add", "Add shop", "plus"],
      ["referrals", "Referrals", "ticket"], ["reviews", "Reviews", "star"]], "overview");
  } else if (seg[1] === "admin" && seg[2] === "shop") {
    title = "Admin";
    sub = [{ href: "/admin?tab=shops", label: "All shops", icon: "left", active: false }];
  } else if (seg[1] === "s" && seg[2]) {
    title = "This shop";
    sub = sections(`/s/${seg[2]}`, [["info", "Shop", "store"], ["review", "Write a review", "pen"], ["partners", "Partner shops", "users"]], "info");
  }

  const link = (it: Item) => (
    <Link key={it.href} href={it.href} onClick={() => setOpen(false)} aria-current={it.active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition ${it.active ? "bg-ink text-paper" : "hover:bg-paper2"}`}>
      <Icon name={it.icon} className="w-[18px] h-[18px]" />{it.label}
    </Link>
  );

  return (
    <>
      {/* phone top bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-paper border-b-2 border-ink">
        <Brand />
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="sidenav" aria-label={open ? "Close menu" : "Open menu"}
          className="grid place-items-center w-11 h-11 rounded-xl border-2 border-ink bg-[#fffaf0]">
          <Icon name={open ? "x" : "menu"} />
        </button>
      </div>

      <aside id="sidenav" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className={`${open ? "block" : "hidden"} lg:block fixed z-20 inset-x-0 top-[70px] bottom-0 lg:top-0 lg:right-auto lg:w-64 overflow-y-auto bg-paper border-r-2 border-ink p-4 lg:p-5`}>
        <div className="hidden lg:block mb-8"><Brand /></div>
        <nav aria-label="Main" className="grid gap-1">{main.map(link)}</nav>
        {sub.length > 0 && (
          <>
            <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted mt-8 mb-2 px-3">{title}</p>
            <nav aria-label={title} className="grid gap-1">{sub.map(link)}</nav>
          </>
        )}
        {inPortal && (
          <form action={logout} className="mt-8">
            <button className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold hover:bg-paper2">
              <Icon name="left" className="w-[18px] h-[18px]" />Log out
            </button>
          </form>
        )}
        <p className="text-xs text-muted mt-10 px-3">Discover local. Shop local. Grow together.</p>
      </aside>
      <main className="lg:pl-64">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 pb-16">{children}</div>
      </main>
    </>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="grid place-items-center w-9 h-9 rounded-full bg-truck text-paper font-display font-extrabold border-2 border-ink">B</span>
      <span className="font-display font-extrabold text-xl tracking-tight">Bazaar<span className="text-truck">Link</span></span>
    </Link>
  );
}
