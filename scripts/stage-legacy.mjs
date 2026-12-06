import { copyFile, mkdir, rm } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const publicDir = new URL("public/", root);
await mkdir(publicDir, { recursive: true });

// GitHub Pages also uses the original photo from the legacy sources.
await copyFile(new URL("legacy/group_photo.jpg", root), new URL("group_photo.jpg", publicDir));

// Remove untracked outputs from older builds so they do not shadow Next routes.
const obsolete = ["about.html", "events.html", "directory.html", "app.js", "events.js",
  "styles.css", "prototype-data.js", "bookloop-leaflet"];
await Promise.all(obsolete.map(name => rm(new URL(name, publicDir), { recursive: true, force: true })));
