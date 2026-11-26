import { redirect } from "next/navigation";
import { login } from "@/lib/actions";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Flash } from "@/components/ui";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const u = await currentUser();
  if (u?.role === "admin") redirect("/admin");
  if (u?.role === "shop") redirect(`/dashboard/${(db.prepare("SELECT slug FROM shops WHERE id=?").get(u.shop_id) as { slug: string }).slug}`);
  const { msg } = await searchParams;
  return (
    <div className="max-w-md mx-auto mt-6">
      <p className="font-mono text-xs tracking-[0.25em] uppercase text-truck">Shopkeepers & admin</p>
      <h1 className="font-display font-extrabold text-4xl mt-2">Log in</h1>
      <p className="text-muted mt-1">Use the email and password your BazaarLink admin gave you.</p>
      <Flash msg={msg} />
      <form action={login} className="card p-6 mt-5 grid gap-4">
        <label className="grid gap-1 font-bold">Email
          <input name="phone" required autoComplete="username" placeholder="owner@shop.com" className="input" />
        </label>
        <label className="grid gap-1 font-bold">Password
          <input name="pin" type="password" required autoComplete="current-password" placeholder="••••••" className="input" />
        </label>
        <button className="btn"><Icon name="right" /> Log in</button>
        <p className="text-xs text-muted">Don&apos;t have an account? Ask the BazaarLink admin to add your shop.</p>
      </form>
    </div>
  );
}
