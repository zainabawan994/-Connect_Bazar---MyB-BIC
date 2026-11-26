import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Shopkeepers land on their own shop; admin goes to the shop list; everyone else logs in.
export default async function MyShop() {
  const u = await currentUser();
  if (u?.role === "shop") redirect(`/dashboard/${(db.prepare("SELECT slug FROM shops WHERE id=?").get(u.shop_id) as { slug: string }).slug}`);
  redirect(u?.role === "admin" ? "/admin?tab=shops" : "/login");
}
