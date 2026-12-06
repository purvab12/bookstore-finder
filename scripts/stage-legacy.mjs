import { copyFile, cp, mkdir, readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const publicDir = new URL("public/", root);
await mkdir(publicDir, { recursive: true });
await Promise.all(["app.js", "about.html", "events.html", "events.js", "styles.css", "prototype-data.js", "group_photo.jpg"].map(
  name => copyFile(new URL(name, root), new URL(name, publicDir)),
));

const leafletDir = new URL("node_modules/leaflet/dist/", root);
const leafletPublic = new URL("bookloop-leaflet/", publicDir);
await mkdir(leafletPublic, { recursive: true });
await Promise.all([
  copyFile(new URL("leaflet.css", leafletDir), new URL("leaflet.css", leafletPublic)),
  copyFile(new URL("leaflet.js", leafletDir), new URL("leaflet.js", leafletPublic)),
  cp(new URL("images/", leafletDir), new URL("images/", leafletPublic), { recursive: true }),
]);

// Share the exact original directory markup. Only the data source and Leaflet asset URLs differ on Next.js.
const directory = (await readFile(new URL("index.html", root), "utf8"))
  .replace(/https:\/\/unpkg\.com\/leaflet@[^"]+\/dist\/(leaflet\.(?:css|js))" integrity="[^"]+" crossorigin=""/g,
    '/bookloop-leaflet/$1"')
  .replace("<body>", '<body data-directory-api="/api/bookstores">');
await writeFile(new URL("directory.html", publicDir), directory);
