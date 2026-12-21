<script setup lang="ts">
import { t } from "../../preferences";
import { title } from "../../catalog/catalog";
import { isExerciseId } from "../../exercises/library";
import { muscleNames } from "../../exercises/domain/muscleRoles";
import { englishNames } from "../../exercises/presentation/englishNames";
import type { sessionReport } from "../sessionReport";
import UiIcon from "../../ui/UiIcon.vue";
defineProps<{ report: NonNullable<ReturnType<typeof sessionReport>> }>();
function sides(left: number, right: number) {
  return t("Л", "L") + " " + left + " · " + t("П", "R") + " " + right;
}
</script>
<template>
  <section class="comparison">
    <h3>{{ t("Выполнение плана", "Plan results") }}</h3>
    <div v-for="row in report.rows" :key="row.slot.slotId" class="item">
      <div class="line">
        <span>{{ title(row.slot.exerciseId) }}</span><strong
          ><UiIcon v-if="row.done === row.planned" name="check" />{{
            row.done
          }}
          / {{ row.planned }}</strong
        >
      </div>
      <small v-if="row.slot.sideBasis"
        >{{ sides(row.left, row.right) }} · {{ row.slot.sets }}
        {{ t("по плану на сторону", "planned per side") }}</small
      >
      <small v-for="[id, count] in row.replacements" :key="id"
        >{{ t("Замена", "Substitution") }} · {{ title(id) }} ×
        {{ count }}</small
      >
      <small v-if="row.values.length"
        >{{
          row.slot.load === "duration"
            ? t("Секунды", "Seconds")
            : t("Повторы", "Reps")
        }}
        · {{ row.values.join(" / ") }}</small
      >
      <small v-if="row.slot.min !== undefined && row.done">
        {{ t("В диапазоне", "On target") }} ({{ row.slot.min
        }}{{ row.slot.max !== row.slot.min ? "–" + row.slot.max : "" }}
        {{ row.slot.load === "duration" ? t("с", "s") : t("повт.", "reps") }}) ·
        {{ row.inRange }} / {{ row.done }}
      </small>
    </div>
    <template v-if="report.extras.length">
      <h3>{{ t("Сверх плана", "Extra sets") }}</h3>
      <div
        class="item line"
        v-for="extra in report.extras"
        :key="extra.entryId"
      >
        <span>{{
          isExerciseId(extra.id) ? title(extra.id) : extra.id
        }}</span><strong>+{{ extra.count }}</strong>
      </div>
    </template>
    <details v-if="report.credits.length">
      <summary>{{ t("Подходы по мышцам", "Sets by muscle") }}</summary>
      <small>{{
        t(
          "Выполнено из запланированных по вашим отметкам. Парные подходы считаются по одной стороне.",
          "Completed vs planned using your marks. Paired sets count once per side.",
        )
      }}</small>
      <small v-if="report.replaced || report.extras.length">{{
        t(
          "Замены и дополнительные подходы в эту таблицу не входят.",
          "Substitutions and extra sets are excluded here.",
        )
      }}</small>
      <div
        class="item line"
        v-for="c in report.credits"
        :key="c.muscle + c.kind"
      >
        <span
          >{{ t(muscleNames[c.muscle], englishNames[c.muscle])
          }}<small>{{
            c.kind === "direct"
              ? t("Прямые", "Direct")
              : t("Косвенные", "Indirect")
          }}</small></span
        >
        <strong v-if="c.left === c.right"
          >{{ c.left }} / {{ c.planned }}</strong
        >
        <span v-else class="split"
          >{{ t("Л", "L") }} {{ c.left }} / {{ c.planned }}<br />{{
            t("П", "R")
          }}
          {{ c.right }} / {{ c.planned }}</span
        >
      </div>
    </details>
  </section>
</template>
<style scoped>
h3 {
  font: var(--type-action);
  margin: 16px 0 6px;
}
.item {
  font: var(--type-label);
  border-top: 1px solid var(--border);
  padding: 11px 0;
}
.line,
strong {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
strong,
.split {
  flex: none;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
strong {
  font: var(--type-action);
  gap: 4px;
}
strong svg {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
  border-radius: 50%;
  padding: 2px;
  width: 19px;
  height: 19px;
}
small {
  display: block;
  margin: 3px 0;
}
details {
  background: var(--panel);
  padding: 0 12px;
  border-radius: var(--radius);
  margin-top: 6px;
}
summary {
  font: var(--type-label);
  padding: 14px 0;
  cursor: pointer;
}
details .item:first-of-type {
  margin-top: 12px;
}
</style>
