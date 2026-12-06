import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase";
import { isId } from "@/lib/admin-fields";
import { shopSelect, type Shop } from "@/lib/models";
import { getProfileExtras } from "@/lib/profile";
import ShopProfile from "@/app/components/shop-profile";

export const dynamic = "force-dynamic";

export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await requireAdmin();
  if (!isId(id)) notFound();
  const { data: shop, error } = await db.from("bookstores").select(shopSelect).eq("id", id)
    .returns<Shop[]>().maybeSingle();
  if (error) throw error;
  if (!shop) notFound();
  return <>
    <p className="bl-panel"><Link href={`/admin/bookstores/${id}`}>Back to editing</Link> · Private preview</p>
    <ShopProfile shop={shop} {...await getProfileExtras(db, id, true)} preview />
  </>;
}
