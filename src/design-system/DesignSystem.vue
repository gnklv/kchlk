<script setup lang="ts">
import { computed, ref, watchEffect, onScopeDispose, onMounted } from "vue";
import { t, locale, theme } from "../preferences";
import BrandLogo from "../BrandLogo.vue";
import UiSegments from "../ui/UiSegments.vue";
import UiIcon from "../ui/UiIcon.vue";
import { icons } from "../ui/icons";
import UiButton from "../ui/UiButton.vue";
import UiNavigation from "../ui/UiNavigation.vue";
import ExercisePreview from "./ExercisePreview.vue";
import SetPreview from "./SetPreview.vue";
import "./gallery.css";

watchEffect(() => {
  document.title = "KCHLK · " + t("Дизайн-система", "Design system");
});
const modes = computed(
  () =>
    [
      { value: "system", label: t("Системная", "System"), icon: "system" },
      { value: "light", label: t("Светлая", "Light"), icon: "light" },
      { value: "dark", label: t("Тёмная", "Dark"), icon: "dark" },
    ] as const,
);
const navigation = computed(
  () =>
    [
      { id: "workout", icon: "workout", label: t("Тренировка", "Workout") },
      {
        id: "exercises",
        icon: "exercises",
        label: t("Упражнения", "Exercises"),
      },
      { id: "history", icon: "history", label: t("История", "History") },
    ] as const,
);
const selected = ref<"workout" | "exercises" | "history">("workout");
const sections = computed(
  () =>
    [
      ["demo", t("Тренировка", "Workout")],
      ["colors", t("Цвета", "Colors")],
      ["type", t("Типографика", "Typography")],
      ["controls", t("Кнопки", "Buttons")],
      ["navigation", t("Навигация", "Navigation")],
      ["layout", t("Сетка", "Layout")],
    ] as const,
);
const tokens = [
  "accent",
  "bg",
  "text",
  "muted",
  "panel",
  "control",
  "border",
  "selected",
  "success",
  "error",
  "focus",
  "muscle",
  "surface",
  "on-accent",
  "track",
  "trail",
  "skin",
  "hair",
  "fabric",
  "fabric-top",
  "plate",
  "steel",
  "rubber",
  "ground",
] as const;
const copied = ref("");
const palette = ref<Record<string, string>>({});
function refresh() {
  copied.value = "";
  const css = getComputedStyle(document.documentElement);
  palette.value = Object.fromEntries(
    tokens.map((key) => [
      key,
      css
        .getPropertyValue("--" + key)
        .trim()
        .toUpperCase(),
    ]),
  );
}
onMounted(() => {
  refresh();
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  onScopeDispose(() => observer.disconnect());
});

const manual = ref(false);
const notice = computed(() =>
  copied.value
    ? (manual.value
        ? t("Скопируйте вручную ", "Copy manually ")
        : t("Скопировано ", "Copied ")) + copied.value
    : "",
);
async function copy(key: string) {
  const value = palette.value[key];
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    manual.value = false;
  } catch {
    manual.value = true;
  }
  copied.value = value;
}
const favorite = ref(false),
  busy = ref(false),
  done = ref(false);
let loading: number | undefined;
function saveDemo() {
  busy.value = true;
  loading = window.setTimeout(() => {
    busy.value = false;
    done.value = true;
  }, 1100);
}
onScopeDispose(() => window.clearTimeout(loading));
</script>
<template>
  <header class="toolbar">
    <div class="wrap top">
      <a href="/" :aria-label="t('К упражнению', 'Open exercise')"
        ><BrandLogo
      /></a>
      <a class="lab" href="/lab">{{ t("Лаборатория", "Camera lab") }} ↗</a>
      <UiSegments
        v-model="theme"
        :options="modes"
        :label="t('Тема', 'Theme')"
      />
      <button
        class="language"
        :aria-label="
          locale === 'ru' ? 'Switch to English' : 'Переключить на русский'
        "
        @click="locale = locale === 'ru' ? 'en' : 'ru'"
      >
        {{ locale === "ru" ? "EN" : "RU" }}
      </button>
    </div>
  </header>
  <main class="wrap">
    <h1>{{ t("Дизайн-система", "Design system") }}</h1>
    <nav class="index" :aria-label="t('Разделы', 'Sections')">
      <a v-for="[id, name] in sections" :key="id" :href="'#' + id">{{
        name
      }}</a>
    </nav>
    <section id="demo" class="columns">
      <div>
        <h2 class="caption">
          01　/　{{ t("Плеер упражнения", "Exercise player") }}
        </h2>
        <ExercisePreview />
      </div>
      <div class="log">
        <h2 class="caption">02　/　{{ t("Запись подхода", "Set entry") }}</h2>
        <SetPreview />
      </div>
    </section>
    <section id="colors">
      <div class="row">
        <h2>{{ t("Палитра", "Palette") }}</h2>
        <span role="status">{{
          notice ||
          t(
            "Нажмите на цвет, чтобы скопировать код",
            "Select a color to copy its code",
          )
        }}</span>
      </div>
      <div class="palette">
        <button v-for="key in tokens" :key="key" @click="copy(key)">
          <span :style="{ background: 'var(--' + key + ')' }" /><b>{{ key }}</b
          ><code>{{ palette[key] }}</code>
        </button>
      </div>
    </section>
    <section id="type">
      <h2>{{ t("Типографика", "Typography") }}</h2>
      <div class="spec">
        <code>KCHLK Display　800</code
        ><strong class="headline">{{ t("Верх тела", "Upper body") }}</strong>
      </div>
      <div class="spec">
        <code>Display　32 / 34</code
        ><strong class="heading">{{
          t("Тяга верхнего блока", "Lat pulldown")
        }}</strong>
      </div>
      <div class="spec">
        <code>Arial　16 / 23</code
        ><span>{{
          t("Настрой вес и количество повторов.", "Set your weight and reps.")
        }}</span>
      </div>
      <div class="spec">
        <code>Arial　14 / 18</code
        ><strong class="metric">62,5 {{ t("кг", "kg") }} × 8　/　01:15</strong>
      </div>
    </section>
    <section id="controls" class="columns">
      <div>
        <h2>{{ t("Кнопки", "Buttons") }}</h2>
        <div class="stack">
          <UiButton :busy @click="saveDemo">{{
            busy
              ? t("Сохранение", "Saving")
              : done
                ? t("Сохранить ещё раз", "Save again")
                : t("Сохранить", "Save")
          }}</UiButton>
          <UiButton
            variant="secondary"
            @click="
              done = false;
              favorite = false;
            "
            :disabled="busy"
            >{{ t("Сбросить", "Reset") }}</UiButton
          >
          <UiButton disabled>{{ t("Недоступно", "Unavailable") }}</UiButton>
          <UiButton
            variant="ghost"
            :aria-pressed="favorite"
            @click="favorite = !favorite"
            ><UiIcon name="star" :filled="favorite" />{{
              favorite
                ? t("В избранном", "In favorites")
                : t("В избранное", "Add to favorites")
            }}</UiButton
          >
        </div>
        <p class="status" role="status">
          {{
            done && !busy
              ? t(
                  "Пример сохранён до перезагрузки",
                  "Example saved until reload",
                )
              : ""
          }}
        </p>
      </div>
      <div id="navigation">
        <h2>{{ t("Навигация", "Navigation") }}</h2>
        <UiNavigation
          v-model="selected"
          :label="t('Пример меню', 'Sample menu')"
          :items="navigation"
        />
        <p class="nav-result" aria-live="polite">
          {{
            selected === "workout"
              ? t("Верх тела · 3 упражнения", "Upper body · 3 exercises")
              : selected === "exercises"
                ? t("Жим штанги лёжа · Грудь", "Barbell bench press · Chest")
                : t("Последний подход · 60 кг × 8", "Last set · 60 kg × 8")
          }}
        </p>
        <h2>{{ t("Иконки", "Icons") }}</h2>
        <div class="icons">
          <span v-for="(_, name) in icons" :key="name"
            ><UiIcon :name /><code>{{ name }}</code></span
          >
        </div>
      </div>
    </section>
    <section id="layout" class="columns">
      <div>
        <h2>{{ t("Сетка", "Grid") }}</h2>
        <div class="grid-example"><i v-for="n in 12" :key="n" /></div>
        <p>
          {{
            t(
              "4 колонки на телефоне, 12 на широком экране. Поля от 16 до 48 px.",
              "4 columns on phones, 12 on wide screens. Margins from 16 to 48 px.",
            )
          }}
        </p>
      </div>
      <div>
        <h2>{{ t("Отступы", "Spacing") }}</h2>
        <div class="spacing">
          <span v-for="step in [1, 2, 3, 4, 6, 8]" :key="step"
            ><i :style="{ width: 'var(--space-' + step + ')' }" /><code>{{
              step * 4
            }}</code></span
          >
        </div>
      </div>
    </section>
  </main>
</template>
