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
  const { build } = await import("vite");
  const [lab] = await build({
    configFile: false,
    logLevel: "silent",
    build: {
      write: false,
      lib: {
        entry: "src/lab/timers/service.ts",
        name: "timerLab",
        formats: ["iife"],
      },
    },
  });
  const source =
    lab.output[0].code +
    "\n" +
    (await readFile(new URL("./worker.js", import.meta.url), "utf8"));
  const manifest = JSON.stringify(resources);
  const version = createHash("sha256")
    .update(manifest)
    .update(source)
    .digest("hex");
  await writeFile(
    join(directory, "sw.js"),
    "const version = " +
      JSON.stringify(version) +
      ", resources = " +
      manifest +
      ";\n" +
      source,
  );
}
