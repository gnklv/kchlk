import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const read = (path) => readFile(join("dist", path));
const html = (await read("index.html")).toString();
const manifest = JSON.parse(await read("manifest.webmanifest"));
assert.equal(manifest.start_url, "./");
assert.equal(manifest.scope, "./");
assert.equal(manifest.display, "standalone");

const worker = (await read("sw.js")).toString();
const header = worker.split("\n", 1)[0];
const recovery = JSON.parse(
  worker.split("\n", 2)[1].slice("const recoveryHtml = ".length, -1),
);
assert.ok(
  recovery.includes('id="startup-error"') &&
    recovery.includes("location.reload()"),
  "Missing startup recovery",
);
assert.ok(
  !recovery.includes('id="app"'),
  "Recovery must work without the application",
);
const records = JSON.parse(header.split(", resources = ")[1].slice(0, -1));
const cache = new Map(records);
assert.equal(records.length, cache.size, "Duplicate cache resource");

const assets = await readdir("dist/assets");
for (const file of [
  "index.html",
  "manifest.webmanifest",
  ...manifest.icons.map((icon) => icon.src),
  ...assets
    .filter((name) => !name.endsWith(".map"))
    .map((name) => "assets/" + name),
]) {
  assert.ok(cache.has(file), "Missing from offline cache: " + file);
}
for (const [file, integrity] of cache) {
  const bytes = await read(file);
  assert.ok(bytes.length, "Empty asset: " + file);
  assert.equal(
    integrity,
    "sha256-" + createHash("sha256").update(bytes).digest("base64"),
    file,
  );
}
const base = "/kchlk/";
const links = Array.from(
  html.matchAll(/(?:src|href)="([^"]+)"/g),
  (match) => match[1],
);
assert.ok(links.includes(base + "manifest.webmanifest"));
assert.ok(
  links.some((url) => url.endsWith(".js")),
  "Missing application entry",
);
for (const url of links) {
  assert.ok(
    url.startsWith(base) && cache.has(url.slice(base.length)),
    "Invalid Pages URL: " + url,
  );
}
console.log("Verified Pages paths and " + cache.size + " offline resources.");
