import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const source = readFileSync(new URL("./worker.js", import.meta.url), "utf8");
const scope = "https://example.org/kchlk/";
const prefix = "kchlk:" + scope + ":";
const version = "a".repeat(64);
const old = prefix + "b".repeat(64);

function worker() {
  const fetch = vi.fn(async () => new Response("verified"));
  const cache = {
    match: vi.fn(),
    put: vi.fn(async () => {}),
    keys: async () => [
      { url: scope + "index.html" },
      { url: scope + "app.js" },
    ],
  };
  const events = {};
  const active = {};
  const registration = { scope, active };
  const caches = {
    keys: vi.fn(async () => [
      old,
      prefix + version,
      prefix + "settings",
      prefix + "lab/:" + version,
      "other-app",
    ]),
    delete: vi.fn(async () => true),
    open: vi.fn(async () => cache),
  };
  runInNewContext(source, {
    URL,
    version,
    resources: [
      ["index.html", "hash"],
      ["app.js", "asset-hash"],
    ],
    Response,
    setTimeout,
    clearTimeout,
    fetch,
    recoveryHtml: "<p>Retry</p>",
    caches,
    self: {
      registration,
      serviceWorker: active,
      clients: { claim: async () => {} },
      addEventListener: (name, handler) => (events[name] = handler),
    },
  });
  const postMessage = vi.fn();
  function dispatch(name) {
    let pending;
    events[name]({
      data: "offline-status",
      ports: [{ postMessage }],
      waitUntil: (promise) => (pending = promise),
    });
    return pending;
  }
  function request(mode = "navigate", path = "") {
    let response;
    events.fetch({
      request: { method: "GET", mode, url: scope + path },
      respondWith: (promise) => (response = promise),
    });
    return response;
  }
  return { caches, registration, dispatch, postMessage, cache, fetch, request };
}

it("retries failed activation cleanup without changing offline readiness", async () => {
  const { caches, dispatch, postMessage } = worker();
  caches.delete.mockRejectedValueOnce(new Error("Storage unavailable"));
  await dispatch("activate");
  await dispatch("message");
  expect(caches.delete.mock.calls).toEqual([[old], [old]]);
  expect(postMessage.mock.calls).toEqual([[true]]);
});

it.each(["installing", "waiting", "active"])(
  "keeps releases if %s changes during cache enumeration",
  async (state) => {
    const { caches, registration, dispatch, postMessage } = worker();
    caches.keys.mockImplementationOnce(async () => {
      registration[state] = {};
      return [old];
    });
    await dispatch("message");
    expect(caches.delete).not.toHaveBeenCalled();
    expect(postMessage.mock.calls).toEqual([[true]]);
  },
);

it.each(["open", "match", "put"])(
  "can launch online after cache %s fails",
  async (operation) => {
    const { caches, cache, request, fetch } = worker();
    const method = operation === "open" ? caches.open : cache[operation];
    method.mockRejectedValueOnce(new Error("Cache unavailable"));
    const response = await request();
    expect(await response.text()).toBe("verified");
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      scope + "index.html",
      expect.objectContaining({ integrity: "hash", cache: "reload" }),
    );
  },
);
it("serves the current release offline without fetching", async () => {
  const { cache, fetch, request } = worker();
  cache.match.mockResolvedValueOnce(new Response("cached"));
  expect(await (await request()).text()).toBe("cached");
  expect(fetch).not.toHaveBeenCalled();
});
it.each(["offline", "incompatible", "missing"])(
  "offers local recovery on %s navigation without caching it",
  async (reason) => {
    const { cache, request, fetch } = worker();
    if (reason === "missing")
      fetch.mockResolvedValueOnce(new Response("missing", { status: 404 }));
    else fetch.mockRejectedValueOnce(new TypeError(reason));
    const response = await request();
    expect(response.status).toBe(503);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).toContain("Retry");
    expect(cache.put).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);
it("never substitutes HTML or unverified bytes for missing chunks", async () => {
  const { request, fetch, caches } = worker();
  caches.open.mockRejectedValueOnce(new Error("Cache unavailable"));
  fetch.mockRejectedValueOnce(new TypeError("integrity"));
  await expect(request("cors", "app.js")).rejects.toThrow("integrity");
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    scope + "app.js",
    expect.objectContaining({ integrity: "asset-hash" }),
  );
  expect(request("cors", "other.js")).toBeUndefined();
});

it("offers recovery even if the navigation stalls before HTML arrives", async () => {
  vi.useFakeTimers();
  try {
    const { caches, request } = worker();
    caches.open.mockReturnValueOnce(new Promise(() => {}));
    const response = request();
    await vi.advanceTimersByTimeAsync(12000);
    expect((await response).status).toBe(503);
  } finally {
    vi.useRealTimers();
  }
});
it("repairs a missing offline shell from the verified network response", async () => {
  const { cache, request } = worker();
  const response = await request();
  expect(await response.text()).toBe("verified");
  const [url, copy] = cache.put.mock.calls[0];
  expect(url).toBe(scope + "index.html");
  expect(await copy.text()).toBe("verified");
});
