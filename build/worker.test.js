import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const source = readFileSync(new URL("./worker.js", import.meta.url), "utf8");
const scope = "https://example.org/kchlk/";
const prefix = "kchlk:" + scope + ":";
const version = "a".repeat(64);
const old = prefix + "b".repeat(64);

function worker() {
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
    open: async () => ({
      keys: async () => [{ url: scope + "index.html" }],
    }),
  };
  runInNewContext(source, {
    URL,
    version,
    resources: [["index.html", "hash"]],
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
  return { caches, registration, dispatch, postMessage };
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
