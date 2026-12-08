import { listCities, listPublishedShops } from "@/lib/catalog";
import { profilePath } from "@/lib/models";
import { publicDb } from "@/lib/supabase";

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("city");
  try {
    const db = publicDb();
    const city = (await listCities(db)).find(item => item.slug === slug);
    if (!city) return Response.json({ error: "Unknown city." }, { status: 404 });
    const shops = await listPublishedShops(city.id, db);
    return Response.json(shops.map(shop => {
      const tags: Record<string, string[]> = {};
      for (const { tag } of shop.bookstore_tags) {
        if (tag) (tags[tag.category] ??= []).push(tag.slug);
      }
      return {
        id: shop.id,
        city: city.slug,
        name: shop.name,
        address: shop.address ?? "",
        neighborhood: shop.neighborhood ?? "",
        location: [shop.latitude, shop.longitude],
        tags,
        href: profilePath(city.slug, shop.slug),
        sample: shop.name.endsWith(" (sample)"),
      };
    }), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not load bookstores." }, { status: 503 });
  }
}
