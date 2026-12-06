import type { publicDb } from "./supabase";
import { draftBucket, photoBucket, type ShopEvent, type ShopPhoto, type Spotlight } from "./models";

type Db = ReturnType<typeof publicDb>;

export async function getProfileExtras(db: Db, shopId: string, preview = false) {
  const [photoResult, spotlightResult, eventResult] = await Promise.all([
    db.from("bookstore_photos").select("id,alt_text,credit,public_path,sort_order,publication_status")
      .eq("bookstore_id", shopId).order("sort_order").returns<ShopPhoto[]>(),
    db.from("owner_spotlights").select("headline,summary,story,byline")
      .eq("bookstore_id", shopId).returns<Spotlight[]>().maybeSingle(),
    db.from("events").select("id,title,venue_name,starts_at,venue_timezone,source_url,rsvp_url,event_status")
      .eq("bookstore_id", shopId).gte("starts_at", new Date().toISOString()).order("starts_at").limit(15).returns<ShopEvent[]>(),
  ]);
  if (photoResult.error) throw photoResult.error;
  if (spotlightResult.error) throw spotlightResult.error;
  if (eventResult.error) throw eventResult.error;
  const photos = await Promise.all(photoResult.data.map(async photo => {
    const url = photo.public_path
      ? db.storage.from(photoBucket).getPublicUrl(photo.public_path).data.publicUrl
      : preview ? (await db.storage.from(draftBucket).createSignedUrl(photo.id, 300)).data?.signedUrl : undefined;
    return url ? { url, alt: photo.alt_text, credit: photo.credit } : null;
  }));
  return { photos: photos.filter(photo => photo !== null), spotlight: spotlightResult.data, events: eventResult.data };
}
