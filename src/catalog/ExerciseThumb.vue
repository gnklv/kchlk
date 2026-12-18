<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref } from "vue";
import { manifests, type ExerciseId } from "../exercises/library";
import { getFigureProportions } from "../exercises/domain/proportions";
import { buildSolids, type Figure } from "../exercises/illustration/model";
import { useMovement } from "../exercises/presentation/useMovement";
import {
  cameraAt,
  exerciseViews,
} from "../exercises/presentation/exerciseViews";
import ContourFigure from "../exercises/illustration/ContourFigure.vue";
import UiIcon from "../ui/UiIcon.vue";
const props = defineProps<{ id: ExerciseId; woman: boolean }>();
const element = ref<HTMLElement>();
const visible = ref(false);
let observer: IntersectionObserver | undefined;
onMounted(() => {
  if (typeof IntersectionObserver === "undefined") {
    visible.value = true;
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      visible.value = entries.at(-1)?.isIntersecting ?? false;
    },
    { root: element.value?.closest("main"), rootMargin: "180px 0px" },
  );
  observer.observe(element.value!);
});
onScopeDispose(() => observer?.disconnect());
const { movement, failed } = useMovement(() =>
  visible.value ? props.id : undefined,
);
const camera = computed(() =>
  cameraAt(props.id, exerciseViews[props.id].presets[0].azimuthDeg),
);
// A poster needs a single pose, no player, animation clock or sampled arc.
const figure = computed<Figure | undefined>(() => {
  const motion = movement.value;
  if (!motion) return;
  const { woman, id } = props;
  const { repetition } = motion;
  const sample = repetition.sample(
    repetition.turnaround * manifests[id].initialFraction,
  );
  const { pose, dynamics, progress, marker } = motion.frame(
    sample,
    getFigureProportions(woman),
  );
  return {
    ...pose,
    woman,
    dynamics,
    progress,
    marker,
    solids: buildSolids({ ...pose, woman }, dynamics),
    muscle: true,
    trail: false,
    closeUp: false,
    path: [],
  };
});
</script>
<template>
  <span class="thumb" ref="element"
    ><ContourFigure class="poster" v-if="figure" :figure :camera /><UiIcon
      v-else-if="failed"
      name="workout" /><slot
  /></span>
</template>

<style scoped>
.thumb {
  position: relative;
  background: var(--panel);
  border-radius: 12px;
  display: grid;
  place-items: center;
  width: var(--thumb-width, 76px);
  height: var(--thumb-height, 74px);
  flex: none;
}
.poster {
  width: 96%;
  height: calc(var(--thumb-height, 74px) - 6px);
}
</style>
