import { citySelect, shopSelect, tagSelect, type City, type Shop, type Tag } from "./models";
import { publicDb } from "./supabase";

export async function listCities(db = publicDb()): Promise<City[]> {
  const { data, error } = await db.from("cities").select(citySelect).order("name");
  if (error) throw error;
  return data;
}
export async function listTags(db = publicDb()): Promise<Tag[]> {
  const { data, error } = await db.from("tags").select(tagSelect).order("category").order("label");
  if (error) throw error;
  return data;
}
export async function listPublishedShops(cityId: string, db = publicDb()): Promise<Shop[]> {
  // Page database reads instead of silently dropping rows at the API row limit.
  const pageSize = 200;
  const shops: Shop[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db.from("bookstores").select(shopSelect)
      .eq("city_id", cityId).eq("publication_status", "published")
      .order("name").order("id").range(offset, offset + pageSize - 1).returns<Shop[]>();
    if (error) throw error;
    shops.push(...data);
    if (data.length < pageSize) return shops;
  }
}
export async function shopBySlug(cityId: string, slug: string, db = publicDb()) {
  const { data, error } = await db.from("bookstores").select(shopSelect)
    .eq("city_id", cityId).eq("slug", slug).eq("publication_status", "published")
    .returns<Shop[]>().maybeSingle();
  if (error) throw error;
  return data;
}
