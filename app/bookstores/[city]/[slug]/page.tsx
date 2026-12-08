import Link from "next/link";
import { notFound } from "next/navigation";
import { listCities, shopBySlug } from "@/lib/catalog";
import { publicDb } from "@/lib/supabase";
import { getProfileExtras } from "@/lib/profile";
import ShopProfile from "@/app/components/shop-profile";

export const dynamic = "force-dynamic";

export default async function Profile({ params }: { params: Promise<{ city: string; slug: string }> }) {
  const { city: slug, slug: bookstoreSlug } = await params;
  const db = publicDb();
  const city = (await listCities(db)).find(item => item.slug === slug);
  if (!city) notFound();
  const shop = await shopBySlug(city.id, bookstoreSlug, db);
  if (!shop) notFound();
  const extras = await getProfileExtras(db, shop.id);
  return <>
    <p><Link href={`/bookstores?city=${encodeURIComponent(city.slug)}`}>Back to {city.name} bookstores</Link></p>
    <ShopProfile shop={shop} {...extras} />
  </>;
}
