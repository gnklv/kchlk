import { ref, watch, watchEffect } from "vue";

export const themes = ["system", "light", "dark"] as const;
export const locales = ["ru", "en"] as const;
export const theme = ref<(typeof themes)[number]>("system");
export const locale = ref<(typeof locales)[number]>("ru");
export function t(ru: string, en: string) {
  return locale.value === "ru" ? ru : en;
}

function read<T extends string>(key: string, choices: readonly [T, ...T[]]): T {
  try {
    const value = window.localStorage.getItem(key);
    return choices.find((choice) => choice === value) ?? choices[0];
  } catch {
    return choices[0];
  }
}

function save(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The current session still works when the browser blocks storage.
  }
}

export function installPreferences() {
  theme.value = read("forma.theme", themes);
  locale.value = read("forma.locale", locales);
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
      save("forma.theme", value);
    },
    { flush: "sync" },
  );
  const stopLang = watchEffect(
    () => {
      root.lang = locale.value;
    },
    { flush: "sync" },
  );
  const stopLocale = watch(locale, (value) => save("forma.locale", value), {
    flush: "sync",
  });
  return () => {
    media.removeEventListener("change", applyTheme);
    stopTheme();
    stopLang();
    stopLocale();
  };
}
