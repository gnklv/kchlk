import {
  createBarbellHinge,
  barbellHingeMovement,
} from "../../families/barbellHinge";
import { lengths } from "../../domain/body";
import {
  cosineEase,
  smoothStep,
  createRepetition,
} from "../../domain/repetition";

const radians = Math.PI / 180;
// Start standing with soft knees. Shift the shins back as the hips
// retreat. Keep knee flexion steady through the deeper part of the hinge.
export const romanianPose = createBarbellHinge(
  (t, { shin, thigh, armReachSq, ankleY }) => {
    const pitch = 71 * radians * t;
    const shinAngle = (4 - 14 * t) * radians;
    const kneeFlexion = (8 + 11 * smoothStep(Math.min(1, t / 0.55))) * radians;
    const thighAngle = kneeFlexion - shinAngle;
    const kneeZ = shin * Math.sin(shinAngle);
    const hipZ = kneeZ - thigh * Math.sin(thighAngle);
    const hipY =
      ankleY + shin * Math.cos(shinAngle) + thigh * Math.cos(thighAngle);
    const shoulderZ = hipZ + lengths.torso * Math.sin(pitch);
    const shoulderY = hipY + lengths.torso * Math.cos(pitch);
    // Keep the shaft close while clearing the thigh and knee envelopes.
    const barZ = 32 - 21 * t;
    const barY = shoulderY - Math.sqrt(armReachSq - (barZ - shoulderZ) ** 2);
    return { hipY, hipZ, kneeZ, pitch, barY, barZ };
  },
  { kneeDrive: false },
);
export default barbellHingeMovement(
  createRepetition(
    { durationMs: 2600, ease: cosineEase },
    { durationMs: 1900, ease: smoothStep },
  ),
  romanianPose,
);
