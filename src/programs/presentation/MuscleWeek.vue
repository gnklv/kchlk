<script setup lang="ts">
import { t } from "../../preferences";
import { title } from "../../catalog/catalog";
import { muscleNames, type MuscleId } from "../../exercises/domain/muscleRoles";
import { englishNames } from "../../exercises/presentation/englishNames";
import type { MuscleWeekRow, CreditChange } from "../muscleWeek";
defineProps<{ rows: MuscleWeekRow[]; editable?: boolean }>();
defineEmits<{ classify: [change: CreditChange] }>();
function name(id: MuscleId) {
  return t(muscleNames[id], englishNames[id]);
}
const roles = {
  primary: () => t("Основная", "Primary"),
  secondary: () => t("Вспомогательная", "Secondary"),
  stabilizers: () => t("Стабилизатор", "Stabilizer"),
};
const labels = {
  direct: () => t("Прямые", "Direct"),
  indirect: () => t("Косвенные", "Indirect"),
};
</script>
<template>
  <details class="muscles">
    <summary>{{ t("Мышцы за неделю", "Muscles this week") }}</summary>
    <p>
      {{
        editable
          ? t(
              "Выберите мышцу. Отметьте прямые подходы, если она цель упражнения, и косвенные, если она помогает. Нажмите ещё раз, чтобы снять отметку.",
              "Select a muscle. Mark sets as direct if you target it or indirect if it assists. Tap again to clear.",
            )
          : t(
              "В таблице только ваши отметки. Изменить их можно в редакторе программы.",
              "Only your entries count toward totals. Edit them in the program editor.",
            )
      }}
    </p>
    <p>
      {{
        t(
          "Дни показывают участие мышцы. В сумме только отметки, по одной стороне. Прочерк — нет отметок.",
          "Days show involvement. Totals count marked sets per side. A dash means no entries.",
        )
      }}
    </p>
    <div class="grid legend">
      <span>{{ t("Мышца", "Muscle") }}</span><span>{{ labels.direct() }}</span
      ><span>{{ labels.indirect() }}</span>
    </div>
    <details
      v-for="row in rows"
      :key="row.muscle"
      class="entry"
      :data-muscle="row.muscle"
    >
      <summary>
        <span class="grid"
          ><span
            >{{ name(row.muscle)
            }}<small
              >{{
                row.days.length === 1 ? t("День", "Day") : t("Дни", "Days")
              }}
              · {{ row.days.map((i) => i + 1).join(", ") }}</small
            ></span
          >
          <strong
            v-for="(_, kind) in labels"
            :key="kind"
            :aria-label="labels[kind]() + ' ' + (row[kind] || '—')"
            >{{ row[kind] || "—" }}</strong
          >
        </span>
      </summary>
      <div
        v-for="source in row.sources"
        :key="source.day + '-' + source.index"
        class="source"
      >
        <b
          >{{ t("День", "Day") }} {{ source.day + 1 }} ·
          {{ title(source.exerciseId) }}</b
        >
        <small
          >{{ roles[source.role]() }} · {{ source.sets }}
          {{
            source.perSide
              ? t("подх. на сторону", "sets per side")
              : t("подх.", "sets")
          }}</small
        >
        <template v-if="source.role !== 'stabilizers'">
          <div
            v-if="editable"
            role="group"
            :aria-label="
              name(row.muscle) +
              ' · ' +
              title(source.exerciseId) +
              ' · ' +
              (source.day + 1)
            "
          >
            <button
              v-for="(label, kind) in labels"
              :key="kind"
              type="button"
              :aria-pressed="source.credit === kind"
              @click="
                $emit('classify', {
                  day: source.day,
                  index: source.index,
                  muscle: row.muscle,
                  credit: source.credit === kind ? undefined : kind,
                })
              "
            >
              {{ label() }}
            </button>
          </div>
          <small v-else>{{
            source.credit
              ? labels[source.credit]()
              : t("Без отметки", "Unmarked")
          }}</small>
        </template>
        <small v-else>{{
          t(
            "Стабилизация в сумму не входит.",
            "Stabilization is excluded from totals.",
          )
        }}</small>
      </div>
    </details>
  </details>
</template>
<style scoped>
details {
  border-top: 1px solid var(--border);
}
summary {
  font: var(--type-label);
  cursor: pointer;
  padding: 14px 0;
}
small,
p,
.legend {
  display: block;
  font: 400 13px/1.35 var(--font-body);
  color: var(--muted);
}
p {
  margin: 0 0 8px;
}
.grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 24% 27%;
  align-items: center;
  text-align: center;
}
.grid > span:first-child {
  text-align: left;
  overflow-wrap: anywhere;
}
.legend {
  font-size: 12px;
  padding: 7px 0;
}
.entry > summary {
  display: block;
  padding: 9px 0;
}
.entry > summary::-webkit-details-marker {
  display: none;
}
.entry .grid > span:after {
  content: "+";
  float: right;
  margin: -18px 6px 0 0;
}
.entry[open] .grid > span:after {
  content: "−";
}
strong {
  font: var(--type-action);
}
.source {
  background: var(--bg);
  border-radius: var(--radius);
  padding: 10px;
  font: var(--type-label);
  margin-bottom: 8px;
}
.source small {
  margin-top: 4px;
}
[role="group"] {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}
button {
  flex: 1;
  min-height: 44px;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  color: inherit;
  background: var(--control);
  font: var(--type-label);
}
button[aria-pressed="true"] {
  color: var(--on-accent);
  background: var(--accent);
  box-shadow: var(--outline);
}
</style>
