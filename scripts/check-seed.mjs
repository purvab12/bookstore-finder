import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const prototype = { window: {} };
runInNewContext(read("legacy/prototype-data.js"), prototype);
const { stores } = prototype.window.bookloopPrototypeData;
const seed = read("supabase/seed.sql");
const migration = read("supabase/migrations/20261206000000_bookloop_directory.sql");
const unquote = (value) => value.replaceAll("''", "'");
const cities = Object.fromEntries([...migration.matchAll(
  /\('([a-f\d-]{36})', '(singapore|new-york|chicago)',/g,
)].map(([, id, slug]) => [id, slug]));

const seededShops = new Map();
for (const [, id, cityId, slug, name, neighborhood, address, lat, lng] of seed.matchAll(
  /\('([a-f\d-]{36})', '([a-f\d-]{36})', '([^']+)', '((?:''|[^'])*)', '((?:''|[^'])*)', '((?:''|[^'])*)', ([\d.-]+), ([\d.-]+), 'published'\)/g,
)) {
  assert.ok(!seededShops.has(slug), "Duplicate seeded shop " + slug);
  seededShops.set(slug, { id, city: cities[cityId], name: unquote(name),
    neighborhood: unquote(neighborhood), address: unquote(address), location: [Number(lat), Number(lng)] });
}

const seededTags = new Map();
for (const [, id, category, slug] of seed.matchAll(
  /\('([a-f\d-]{36})'::uuid, '(selection|atmosphere|experience|practical)', '([^']+)'\)/g,
)) {
  if (!seededTags.has(id)) seededTags.set(id, []);
  seededTags.get(id).push(category + "/" + slug);
}

assert.equal(seededShops.size, stores.length);
assert.equal(new Set([...seededShops.values()].map(({ id }) => id)).size, stores.length);
assert.doesNotMatch(migration, /\(sample\)|@bookloop\.test/);
for (const store of stores) {
  const seeded = seededShops.get(store.id);
  assert.ok(seeded, "Missing seeded shop " + store.id);
  for (const field of ["city", "name", "neighborhood", "address"]) assert.equal(seeded[field], store[field], store.id);
  assert.deepEqual(seeded.location, [...store.location], store.id);
  const tags = Object.entries(store.tags).flatMap(([category, items]) => Array.from(items, (tag) => category + "/" + tag));
  assert.deepEqual(seededTags.get(seeded.id)?.sort(), tags.sort(), store.id);
}
console.log("Seed fixtures match all %d prototype shops and their tag assignments.", stores.length);
