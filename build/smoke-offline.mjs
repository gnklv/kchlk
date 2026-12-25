import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { resources, verifyRelease } from "./verify-release.mjs";

const base = "/kchlk/";
const worker = await readFile("dist/sw.js");
const hash = createHash("sha256").update(worker).digest("hex");
const files = new Map(
  await Promise.all(
    resources(worker).map(async ([name]) => [
      name,
      await readFile("dist/" + name),
    ]),
  ),
);
files.set("sw.js", worker);
const missing = [...files.keys()].find((name) =>
  /^assets\/motion-.*\.js$/.test(name),
);
assert.ok(missing, "Expected a lazy movement chunk");
const mime = {
  js: "text/javascript",
  css: "text/css",
  html: "text/html; charset=utf-8",
  webmanifest: "application/manifest+json",
  png: "image/png",
  svg: "image/svg+xml",
  woff2: "font/woff2",
};
let misses = 0;
const server = createServer((request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const name = path.startsWith(base)
    ? path.slice(base.length) || "index.html"
    : "";
  const bytes = files.get(name);
  if (name === missing && !bytes) misses++;
  response.writeHead(bytes ? 200 : 404, {
    "Cache-Control": "no-store",
    "Content-Type": mime[name.split(".").at(-1)] ?? "application/octet-stream",
  });
  response.end(bytes);
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const site = "http://127.0.0.1:" + server.address().port + base;

async function rejectIncompleteUpdate(page) {
  files.set(missing, files.get("index.html"));
  await assert.rejects(
    verifyRelease(site, hash, 1),
    (error) =>
      error.message.includes(missing) &&
      error.message.includes("SHA-256 mismatch"),
  );
  files.delete(missing);
  await assert.rejects(
    verifyRelease(site, hash, 1),
    (error) => error.message.includes(missing) && error.message.includes("404"),
  );
  misses = 0;
  files.set(
    "sw.js",
    worker
      .toString()
      .replace(
        /const version = "[a-f0-9]{64}"/,
        'const version = "' + "0".repeat(64) + '"',
      ),
  );
  await assert.rejects(
    verifyRelease(site, hash, 1),
    /sw\.js .*SHA-256 mismatch/,
  );
  const result = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const old = registration.active;
    const change = new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("Timed out waiting for the candidate worker")),
        15000,
      );
      registration.addEventListener(
        "updatefound",
        () => {
          const candidate = registration.installing;
          candidate.addEventListener("statechange", () => {
            if (candidate.state !== "installing") {
              clearTimeout(timer);
              resolve(candidate.state);
            }
          });
        },
        { once: true },
      );
    });
    await registration.update();
    return [
      await change,
      registration.active === old && navigator.serviceWorker.controller === old,
      !!registration.waiting,
    ];
  });
  assert.deepEqual(result, ["redundant", true, false]);
  assert.ok(misses > 0, "Installation did not request the missing chunk");
  console.log(
    "Missing chunk rejected by release verification and worker installation:",
    missing,
  );
}

async function openSettings(page) {
  await page.getByRole("button", { name: "Настройки", exact: true }).click();
  await page.getByText("Готово к работе офлайн", { exact: true }).waitFor();
}

async function exerciseOffline(context) {
  const page = await context.newPage();
  await page.goto(site);
  await page
    .getByRole("button", { name: "К упражнениям", exact: true })
    .click();
  await openSettings(page);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await rejectIncompleteUpdate(page);
  await context.setOffline(true);
  await page.close();
  server.close();
  server.closeAllConnections();
  const tab = await context.newPage();
  const response = await tab.goto(site + "#/bench");
  assert.ok(response.ok() && response.fromServiceWorker());
  await tab
    .getByRole("button", { name: "Подсветка мышц", exact: true })
    .waitFor();
  await tab.getByRole("button", { name: "В тренировку", exact: true }).click();
  return tab;
}

async function test(browser) {
  const context = await browser.newContext({
    locale: "ru-RU",
    viewport: { width: 390, height: 844 },
  });
  context.setDefaultTimeout(10000);
  const errors = [];
  context.on("weberror", (event) => errors.push(event.error().message));
  const page = await exerciseOffline(context);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const backup = async () => {
    await openSettings(page);
    const download = page.waitForEvent("download");
    await click("Скачать");
    const path = await (await download).path();
    const data = JSON.parse(await readFile(path, "utf8"));
    await page.keyboard.press("Escape");
    return { path, data };
  };

  await click("Начать тренировку");
  const weight = page.locator(".upcoming input").first();
  await weight.fill("42");
  await click("Приостановить тренировку");
  await page.reload();
  await page
    .getByRole("button", { name: "Продолжить тренировку", exact: true })
    .waitFor();
  const { path, data } = await backup();
  assert.equal(data.journal.draft[0].sets[0].weight, "42");
  await click("Продолжить тренировку");
  await weight.fill("37");
  assert.equal((await backup()).data.journal.draft[0].sets[0].weight, "37");
  await openSettings(page);
  await page.locator("input[type=file]").setInputFiles(path);
  await Promise.all([page.waitForEvent("load"), click("Заменить данные")]);
  await page
    .getByRole("button", { name: "Продолжить тренировку", exact: true })
    .waitFor();
  const restored = (await backup()).data;
  for (const key of ["journal", "profile", "theme", "locale"])
    assert.deepEqual(restored[key], data[key], key);
  assert.deepEqual(errors, []);
  console.log(
    "Offline navigation, exercise, paused draft and backup round trip passed.",
  );
}
let browser;
try {
  await verifyRelease(site, hash, 1);
  browser = await chromium.launch({ channel: "chrome" });
  await test(browser);
} finally {
  if (server.listening) server.close();
  server.closeAllConnections();
  await browser?.close();
}
