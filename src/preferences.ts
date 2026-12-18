import { ref, watch, watchEffect } from "vue";

export const themes = ["system", "light", "dark"] as const;
export const locales = ["ru", "en"] as const;
export const theme = ref<(typeof themes)[number]>("system");
export const locale = ref<(typeof locales)[number]>("ru");
export function t(ru: string, en: string) {
  return locale.value === "ru" ? ru : en;
}

function read<T extends string>(
  key: "theme" | "locale",
  choices: readonly [T, ...T[]],
): T {
  try {
    const current = window.localStorage.getItem(`kchlk.${key}`);
    const value = current ?? window.localStorage.getItem(`forma.${key}`);
    const selected = choices.find((choice) => choice === value);
    if (current === null && selected !== undefined) save(key, selected);
    return selected ?? choices[0];
  } catch {
    return choices[0];
  }
}

function save(key: "theme" | "locale", value: string) {
  try {
    window.localStorage.setItem(`kchlk.${key}`, value);
  } catch {
    // The current session still works when the browser blocks storage.
  }
}

export function installPreferences() {
  theme.value = read("theme", themes);
  locale.value = read("locale", locales);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  const tint = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  function applyTheme() {
    root.dataset.theme =
      theme.value === "system"
        ? media.matches
          ? "dark"
          : "light"
        : theme.value;
    if (tint)
      tint.content = getComputedStyle(root).getPropertyValue("--bg").trim();
  }
  media.addEventListener("change", applyTheme);
  applyTheme();
  const stopTheme = watch(
    theme,
    (value) => {
      applyTheme();
      save("theme", value);
    },
    { flush: "sync" },
  );
  const stopLang = watchEffect(
    () => {
      root.lang = locale.value;
    },
    { flush: "sync" },
  );
  const stopLocale = watch(locale, (value) => save("locale", value), {
    flush: "sync",
  });
  return () => {
    media.removeEventListener("change", applyTheme);
    stopTheme();
    stopLang();
    stopLocale();
  };
}
