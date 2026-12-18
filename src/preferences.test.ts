import { afterEach, expect, it, vi } from "vitest";
import { installPreferences, locale, t, theme } from "./preferences";

const media = Object.assign(new EventTarget(), { matches: false });
let dispose: () => void;
function setup(storage: Storage | Pick<Storage, "getItem" | "setItem">) {
  const root = { dataset: { theme: "" }, lang: "" };
  media.matches = true;
  vi.stubGlobal("window", { localStorage: storage, matchMedia: () => media });
  vi.stubGlobal("document", {
    documentElement: root,
    querySelector: () => null,
  });
  dispose = installPreferences();
  return root;
}
afterEach(() => {
  dispose();
  vi.unstubAllGlobals();
});
it("follows system changes only when system mode is selected", () => {
  const root = setup({ getItem: () => null, setItem: vi.fn() });
  expect(root.dataset.theme).toBe("dark");
  media.matches = false;
  media.dispatchEvent(new Event("change"));
  expect(root.dataset.theme).toBe("light");
  theme.value = "light";
  media.matches = true;
  media.dispatchEvent(new Event("change"));
  expect(root.dataset.theme).toBe("light");
  theme.value = "system";
  expect(root.dataset.theme).toBe("dark");
});
it("restores settings and persists explicit changes", () => {
  const setItem = vi.fn();
  const root = setup({
    getItem: (key) => (key === "kchlk.locale" ? "en" : "light"),
    setItem,
  });
  expect(root.lang).toBe("en");
  expect(t("Тема", "Theme")).toBe("Theme");
  expect(root.dataset.theme).toBe("light");
  locale.value = "ru";
  theme.value = "dark";
  expect(root.lang).toBe("ru");
  expect(setItem).toHaveBeenCalledWith("kchlk.locale", "ru");
  expect(setItem).toHaveBeenCalledWith("kchlk.theme", "dark");
});
it.each(["invalid", "blocked"])(
  "uses defaults and allows changes when storage is %s",
  (state) => {
    function access() {
      if (state === "blocked") throw new Error("Access denied");
      return "unknown";
    }
    const root = setup({ getItem: access, setItem: access });
    expect(theme.value).toBe("system");
    expect(root.lang).toBe("ru");
    locale.value = "en";
    theme.value = "light";
    expect(root.lang).toBe("en");
    expect(root.dataset.theme).toBe("light");
  },
);
it("copies legacy settings without overriding newer preferences", () => {
  const values = new Map([
    ["forma.theme", "light"],
    ["forma.locale", "en"],
    ["kchlk.theme", "dark"],
  ]);
  const root = setup({
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  });
  expect(root.lang).toBe("en");
  expect(theme.value).toBe("dark");
  expect(values.get("kchlk.locale")).toBe("en");
  expect(values.get("kchlk.theme")).toBe("dark");
});
