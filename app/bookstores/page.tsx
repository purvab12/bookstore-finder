import type { Metadata } from "next";
import Directory from "./directory";
import DirectoryHero from "./directory-hero";
import { isCityId } from "./directory-data";

export const metadata: Metadata = {
  title: { absolute: "bookloop — Find your next bookshop" },
};

export default async function BookstoresPage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string | string[]; q?: string | string[]; tag?: string | string[] }>;
}) {
  const params = await searchParams;
  const city = Array.isArray(params.city) ? params.city[0] : params.city;
  const search = Array.isArray(params.q) ? params.q[0] : params.q;
  const tags = params.tag === undefined ? [] : Array.isArray(params.tag) ? params.tag : [params.tag];
  return (
    <Directory initialCity={isCityId(city) ? city : null} initialSearch={search ?? ""} initialTags={tags}>
      <DirectoryHero />
    </Directory>
  );
}
