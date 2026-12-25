import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Include every lazy chunk, even movements that have never been opened.
export async function writeOfflineWorker(directory, bundle) {
  const files = [
    ...Object.keys(bundle).filter((name) => !name.endsWith(".map")),
    "manifest.webmanifest",
    "kk-180.png",
    "kk-192.png",
    "kk-512.png",
  ].sort();
  const resources = await Promise.all(
    files.map(async (name) => {
      const bytes = await readFile(join(directory, name));
      return [
        name,
        "sha256-" + createHash("sha256").update(bytes).digest("base64"),
      ];
    }),
  );
  const source = await readFile(
    new URL("./worker.js", import.meta.url),
    "utf8",
  );
  const html = await readFile(join(directory, "index.html"), "utf8");
  const fragment = html.match(
    /<!-- startup:start -->([\s\S]*?)<!-- startup:end -->/,
  )?.[1];
  if (!fragment || /\s(?:src|href)=/.test(fragment))
    throw new Error("Expected self-contained startup UI");
  const recoveryHtml = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>KCHLK</title></head><body>${fragment}</body></html>`;
  const manifest = JSON.stringify(resources);
  const version = createHash("sha256")
    .update(manifest)
    .update(source)
    .update(recoveryHtml)
    .digest("hex");
  await writeFile(
    join(directory, "sw.js"),
    "const version = " +
      JSON.stringify(version) +
      ", resources = " +
      manifest +
      ";\n" +
      "const recoveryHtml = " +
      JSON.stringify(recoveryHtml) +
      ";\n" +
      source,
  );
}
