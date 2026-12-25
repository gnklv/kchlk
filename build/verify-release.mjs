import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

export function resources(worker) {
  const header = worker.toString().split("\n", 1)[0];
  const files = JSON.parse(header.split(", resources = ")[1].slice(0, -1));
  assert.ok(
    files.some(([path]) => path === "index.html"),
    "Missing shell",
  );
  return files;
}

export async function verifyRelease(site, hash, attempts = 10) {
  assert.match(hash, /^[a-f0-9]{64}$/);
  const base = new URL(site.endsWith("/") ? site : site + "/");
  async function verify(path, expected) {
    const url = new URL(path, base);
    assert.ok(url.href.startsWith(base.href));
    for (let i = 1; i <= attempts; i++) {
      url.searchParams.set("release", hash);
      url.searchParams.set("attempt", String(i));
      try {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(8000),
          redirect: "error",
          cache: "no-store",
        });
        if (!response.ok) {
          await response.body?.cancel();
          throw new Error("HTTP " + response.status);
        }
        const bytes = Buffer.from(await response.arrayBuffer());
        const digest = createHash("sha256").update(bytes).digest("base64");
        if ("sha256-" + digest !== expected)
          throw new Error("SHA-256 mismatch");
        return bytes;
      } catch (error) {
        const reason = url.pathname + " · " + error.message;
        if (i === attempts) throw new Error(reason, { cause: error });
        console.warn(reason + " · retry " + i);
        await delay(5000);
      }
    }
  }
  // Parse only the worker whose bytes match the artifact verified before deployment.
  const worker = await verify(
    "sw.js",
    "sha256-" + Buffer.from(hash, "hex").toString("base64"),
  );
  const queue = resources(worker);
  const total = queue.length;
  queue.push(["./", queue.find(([file]) => file === "index.html")[1]]);
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (queue.length) await verify(...queue.shift());
    }),
  );
  console.log(
    "Verified worker, site root and " + total + " published resources.",
  );
}

if (import.meta.main)
  await verifyRelease(process.env.SITE_URL, process.env.WORKER_HASH);
