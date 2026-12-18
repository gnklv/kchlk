import { defineMovement } from "../../domain/defineMovement";
import { getBicepsDynamics } from "../../domain/bicepsDynamics";
import {
  dumbbellBicepsCurlRepetition,
  getDumbbellBicepsCurlArm,
} from "../../domain/dumbbellBicepsCurl";
export default defineMovement({
  repetition: dumbbellBicepsCurlRepetition,
  pose: (t, shape) => ({
    arm: getDumbbellBicepsCurlArm(t, shape.shoulderOffset),
  }),
  track: ({ arm }) => arm.grip,
  dynamics: ({ arm }, returning) => getBicepsDynamics(arm, returning),
});
