<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import BrandLogo from "../../BrandLogo.vue";
import UiButton from "../../ui/UiButton.vue";
import { t, locale } from "../../preferences";
import { offline } from "../../platform/offline";
import {
  changeVisibility,
  delay,
  durations,
  engines,
  finish,
  show,
  history,
  insert,
  update,
  type Trial,
} from "./trials";
const home = import.meta.env.BASE_URL;
const modes = {
  open: () => t("На экране", "Open"),
  background: () => t("В фоне", "Background"),
  locked: () => t("Блокировка", "Locked"),
};
const observations = {
  phone: () => t("Телефон", "Phone"),
  watch: () => t("Часы", "Watch"),
  late: () => t("Поздно", "Late"),
  none: () => t("Нет сигнала", "Missed"),
};
const notifications = {
  requested: () => t("Запрос отправлен", "Requested"),
  accepted: () => t("Запрос принят", "Request accepted"),
  failed: () => t("Ошибка уведомления", "Notification failed"),
  stale: () => t("Сигнал устарел", "Signal expired"),
};
const engine = ref<Trial["engine"]>("Main Thread");
const scenario = ref<Trial["scenario"]>("open");
const duration = ref<Trial["seconds"]>(15);
const rows = ref<Trial[]>([]);
const active = computed(() =>
  rows.value.find((row) => row.state === "pending"),
);
const now = ref(Date.now());
const busy = ref(true);
const error = ref(false);
const permission = () =>
  typeof Notification === "undefined" ? "unsupported" : Notification.permission;
const access = ref(permission());
const controlled = ref(!!navigator.serviceWorker?.controller);
function checkControl() {
  controlled.value = !!navigator.serviceWorker?.controller;
}
const ready = computed(
  () => offline.status.value === "ready" && controlled.value,
);
const left = computed(() =>
  active.value
    ? Math.max(0, Math.ceil((active.value.end - now.value) / 1000))
    : duration.value,
);
const clock = (s: number) =>
  [Math.floor(s / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
const unit = computed(() => t(" с", " s"));
let dedicated: Worker | undefined;
let alarm: number | undefined;
let poll: number;
async function reload() {
  try {
    rows.value = await history();
    now.value = Date.now();
    access.value = permission();
  } catch {
    error.value = true;
  }
}
async function allow() {
  try {
    access.value = await Notification.requestPermission();
  } catch {
    access.value = permission();
  }
}
function stop() {
  clearTimeout(alarm);
  dedicated?.terminate();
  dedicated = undefined;
}
async function fail(id: string) {
  await update(id, (row) => {
    if (row.state === "pending") row.state = "failed";
  }).catch(() => (error.value = true));
  await reload();
}
// A dedicated worker records its own timestamp before asking its owner to display the alert.
function notify(run: Trial) {
  return show(run, () => navigator.serviceWorker.getRegistration());
}
async function start() {
  if (busy.value || active.value) return;
  access.value = permission();
  busy.value = true;
  stop();
  const start = Date.now();
  const trial: Trial = {
    id:
      crypto.randomUUID?.() ??
      crypto.getRandomValues(new Uint32Array(4)).join("-"),
    engine: engine.value,
    seconds: duration.value,
    scenario: scenario.value,
    start,
    end: start + duration.value * 1000,
    notify: ready.value && access.value === "granted",
    state: "pending",
    ru: locale.value === "ru",
    standalone: matchMedia("(display-mode: standalone)").matches,
    offline: !navigator.onLine,
  };
  try {
    await insert(trial);
    rows.value = [trial, ...rows.value];
    now.value = start;
    if (trial.engine === "Service Worker") {
      const controller = navigator.serviceWorker.controller;
      if (!controller) throw Error();
      controller.postMessage({ type: "timer-lab:start", id: trial.id });
    } else if (trial.engine === "Web Worker") {
      dedicated = new Worker(new URL("./dedicated.ts", import.meta.url), {
        type: "module",
      });
      dedicated.onerror = () => void fail(trial.id);
      dedicated.onmessage = (event) => {
        if (event.data === "error") void fail(trial.id);
        else void notify(event.data).catch(() => (error.value = true));
      };
      dedicated.postMessage(trial);
    } else {
      alarm = window.setTimeout(
        () => void finish(trial.id, notify).catch(() => fail(trial.id)),
        Math.max(0, trial.end - Date.now()),
      );
    }
  } catch {
    await fail(trial.id);
  } finally {
    busy.value = false;
  }
}
async function cancel() {
  const run = active.value;
  if (!run) return;
  busy.value = true;
  try {
    await update(run.id, (row) => {
      if (row.state === "pending") row.state = "cancelled";
    });
    stop();
    if (run.engine === "Service Worker")
      navigator.serviceWorker.controller?.postMessage({
        type: "timer-lab:cancel",
        id: run.id,
      });
    await reload();
  } catch {
    error.value = true;
  } finally {
    busy.value = false;
  }
}
async function observe(id: string, result: Trial["observed"]) {
  try {
    await update(id, (row) => (row.observed = result));
    await reload();
  } catch {
    error.value = true;
  }
}
async function visibility() {
  const run = rows.value[0];
  const at = Date.now(),
    hidden = document.hidden;
  if (run && (run.state === "pending" || (run.hidden && !run.returned))) {
    try {
      await update(run.id, (row) => changeVisibility(row, hidden, at));
    } catch {
      error.value = true;
    }
  }
  if (!hidden) await reload();
}
onMounted(async () => {
  navigator.serviceWorker?.addEventListener("controllerchange", checkControl);
  checkControl();
  await reload();
  await visibility();
  busy.value = false;
  document.addEventListener("visibilitychange", visibility);
  poll = window.setInterval(() => {
    if (document.hidden) return;
    now.value = Date.now();
    if (
      (active.value && now.value >= active.value.end) ||
      (rows.value[0]?.notification === "requested" &&
        now.value < rows.value[0].end + 15000)
    )
      void reload();
  }, 500);
});
onUnmounted(() => {
  navigator.serviceWorker?.removeEventListener(
    "controllerchange",
    checkControl,
  );
  stop();
  clearInterval(poll);
  document.removeEventListener("visibilitychange", visibility);
});
function download() {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          { browser: navigator.userAgent, trials: rows.value },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  link.download = "kchlk-timers.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
function result(row: Trial) {
  const ms = delay(row);
  if (ms !== undefined) return (ms > 0 ? "+" : "") + ms + t(" мс", " ms");
  if (row.state === "cancelled") return t("Отменён", "Cancelled");
  if (row.state === "failed") return t("Ошибка", "Failed");
  return now.value >= row.end
    ? t("Нет записи", "No result")
    : t("Идёт", "Running");
}
</script>
<template>
  <div class="lab">
    <header>
      <BrandLogo /><a :href="home">{{ t("К тренировкам", "Back to app") }} ↗︎</a>
    </header>
    <h1>{{ t("Лаборатория таймеров", "Timer lab") }}</h1>
    <section class="display">
      <div>
        <span>{{ active?.engine ?? engine }}</span><span>{{
          modes[active?.scenario ?? scenario]()
        }}</span>
      </div>
      <strong role="timer">{{ clock(left) }}</strong>
      <div class="track">
        <i
          :style="{ width: (left / (active?.seconds ?? duration)) * 100 + '%' }"
        />
      </div>
    </section>
    <p role="alert" v-if="error">
      {{
        t(
          "Не удалось записать замер. Проверьте доступ к хранилищу.",
          "Could not save trial. Check storage access.",
        )
      }}
    </p>
    <template v-if="!active">
      <div class="options">
        <button
          v-for="e in engines"
          :key="e"
          :aria-pressed="engine === e"
          :disabled="e === 'Service Worker' && !ready"
          @click="engine = e"
        >
          {{ e }}
        </button>
      </div>
      <div class="options">
        <button
          v-for="d in durations"
          :key="d"
          :aria-pressed="duration === d"
          @click="duration = d"
        >
          {{ d }}{{ unit }}
        </button>
      </div>
      <div class="options">
        <button
          v-for="(label, key) in modes"
          :key="key"
          :aria-pressed="scenario === key"
          @click="scenario = key"
        >
          {{ label() }}
        </button>
      </div>
      <p v-if="!ready">
        {{
          t(
            "Service Worker и уведомления доступны в готовой офлайн-сборке по HTTPS или на localhost.",
            "Service Worker and alerts require an offline-ready build on HTTPS or localhost.",
          )
        }}
      </p>
      <p v-else-if="access === 'unsupported'">
        {{
          t(
            "На iPhone откройте KCHLK с экрана «Домой». Сейчас доступен только замер времени.",
            "On iPhone, launch KCHLK from the Home Screen. Timing only for now.",
          )
        }}
      </p>
      <p v-else-if="access === 'denied'">
        {{
          t(
            "Уведомления запрещены в настройках. Доступен замер времени.",
            "Notifications blocked in settings. Timing only.",
          )
        }}
      </p>
      <button v-else-if="access === 'default'" class="enable" @click="allow">
        {{ t("Разрешить уведомления", "Enable notifications") }} ↗︎
      </button>
      <p v-else>✓ {{ t("Уведомления разрешены", "Notifications allowed") }}</p>
      <UiButton
        icon="play"
        :disabled="busy || error || (engine === 'Service Worker' && !ready)"
        @click="start"
        >{{ t("Запустить", "Start") }} · {{ duration }}{{ unit }}</UiButton
      >
    </template>
    <template v-else>
      <p role="status">
        {{
          !left
            ? t(
                "Время вышло. Если записи нет, подождите 10 секунд, затем остановите тест.",
                "Deadline passed. If missing, wait 10 seconds then stop the test.",
              )
            : active.scenario === "locked"
              ? t(
                  "Заблокируйте телефон до сигнала.",
                  "Lock your phone until the alert.",
                )
              : active.scenario === "background"
                ? t(
                    "Переключитесь в другое приложение.",
                    "Switch to another app.",
                  )
                : t("Оставьте лабораторию открытой.", "Keep this screen open.")
        }}
      </p>
      <UiButton variant="secondary" :disabled="busy" @click="cancel">{{
        t("Остановить тест", "Stop trial")
      }}</UiButton>
    </template>
    <div class="heading">
      <h2>{{ t("Замеры", "Trials") }} · {{ rows.length }}</h2>
      <button v-if="rows.length" @click="download">
        {{ t("Скачать JSON", "Save JSON") }} ↓
      </button>
    </div>
    <p>
      {{
        t(
          "Задержка считается до запуска кода. Отметьте вручную, где вы заметили сигнал.",
          "Delay measures code execution. Mark where you noticed the alert.",
        )
      }}
    </p>
    <article v-for="row in rows" :key="row.id">
      <div class="heading">
        <b>{{ row.engine }}</b><strong>{{ result(row) }}</strong>
      </div>
      <small
        >{{ new Date(row.start).toLocaleTimeString() }} ·
        {{ modes[row.scenario]() }} · {{ row.seconds }}{{ unit
        }}<template v-if="row.fired">
          → {{ ((row.fired - row.start) / 1000).toFixed(3)
          }}{{ unit }}</template
        ></small
      >
      <small v-if="row.hidden"
        >{{ t("В фоне с", "Hidden since") }}
        {{ new Date(row.hidden).toLocaleTimeString() }}
        {{
          row.returned ? "– " + new Date(row.returned).toLocaleTimeString() : ""
        }}</small
      >
      <small v-if="row.notification">{{
        notifications[row.notification]()
      }}</small>
      <small v-if="row.requestedAt"
        >{{ t("Запрос через", "Request after") }}
        {{ ((row.requestedAt - row.start) / 1000).toFixed(3) }}{{ unit }}</small
      >
      <small v-else-if="!row.notify">{{
        t("Без уведомления", "Timing only")
      }}</small>
      <div class="options" v-if="row.notify && now >= row.end">
        <button
          v-for="(label, key) in observations"
          :key="key"
          :aria-pressed="row.observed === key"
          @click="observe(row.id, key)"
        >
          {{ label() }}
        </button>
      </div>
    </article>
  </div>
</template>
<style scoped>
:global(body) {
  margin: 0;
}
.lab {
  padding: 18px 16px 48px;
  max-width: 550px;
  margin: auto;
  font: var(--type-body);
  display: grid;
  gap: 13px;
}
header,
.heading,
.display div {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
header {
  font-size: 29px;
}
h1,
h2,
p {
  margin: 0;
}
h1 {
  font: var(--type-heading);
}
h2 {
  font: var(--type-action);
}
a,
button {
  font: var(--type-label);
  color: inherit;
  cursor: pointer;
  min-height: 44px;
  display: flex;
  align-items: center;
  background: none;
  border: 0;
  justify-content: center;
}
.display {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
  padding: 15px 18px;
  font: var(--type-label);
  border-radius: var(--radius);
}
.display strong {
  display: block;
  font: var(--type-title);
  font-size: clamp(68px, 22vw, 110px);
  text-align: center;
  margin: 6px 0 12px;
}
.track {
  background: #11141335;
  height: 6px;
  transform: skewX(-20deg);
}
.track i {
  height: 100%;
  background: currentColor;
}
.options {
  display: flex;
  gap: 4px;
}
.options button {
  background: var(--panel);
  flex: 1;
  padding: 3px;
  border-radius: 8px;
  font-size: clamp(12px, 3.4vw, 14px);
}
.options [aria-pressed="true"] {
  background: var(--text);
  color: var(--bg);
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
p,
small {
  color: var(--muted);
  font-size: 14px;
}
.enable {
  text-decoration: underline;
}
article {
  display: grid;
  gap: 5px;
  border-top: 1px solid var(--border);
  padding: 12px 0;
}
article strong {
  font: var(--type-action);
}
</style>
