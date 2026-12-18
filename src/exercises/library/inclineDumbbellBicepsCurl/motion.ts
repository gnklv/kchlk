import { createTorso, lengths, type Side } from "../../domain/body";
import { getBicepsDynamics } from "../../domain/bicepsDynamics";
import { dumbbellBicepsCurlRepetition } from "../../domain/dumbbellBicepsCurl";
import { defineMovement } from "../../domain/defineMovement";
import type { Point3 } from "../../domain/geometry";
import { advance, dumbbell } from "../../equipment/dumbbell";
import { uprightBench } from "../../equipment/dimensions";

export default defineMovement({
  repetition: dumbbellBicepsCurlRepetition,
  pose(progress, { hipOffset, shoulderOffset }) {
    const center: Point3 = [0, 0, 0],
      pitch = -Math.PI / 6;
    const trunk = createTorso(center, pitch, shoulderOffset);
    const { floorY, seatY, backZ } = uprightBench;
    const contacts: { name: string; point: Point3; target: Point3 }[] = [
      { name: "Сиденье", point: [0, -23, 0], target: [0, seatY, 0] },
      {
        name: "Спинка",
        point: trunk.point(0, 86, -28),
        target: trunk.point(0, 86, backZ),
      },
    ];
    const angle = ((8 + 129 * progress) * Math.PI) / 180;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    // A small lateral offset keeps the inside plates outside the seat and thighs.
    const lateral =
      (81 - shoulderOffset) / (lengths.upperArm + lengths.elbowToGrip);
    const down = Math.sqrt(1 - lateral ** 2);
    function side(sign: Side) {
      const hip: Point3 = [sign * hipOffset, 0, 0];
      const knee: Point3 = [
        sign * 36,
        0,
        Math.sqrt(lengths.thigh ** 2 - (36 - hipOffset) ** 2),
      ];
      const ankle: Point3 = [knee[0], -lengths.shin, knee[2]];
      const { shoulder, clavicle } = trunk.shoulderGirdle(sign);
      const x = sign * lateral;
      const elbow = advance(shoulder, [x, -down, 0], lengths.upperArm);
      const grip = advance(
        elbow,
        [x, -down * c, down * s],
        lengths.elbowToGrip,
      );
      const axis: Point3 = [down, x * c, -x * s];
      const weight = dumbbell(grip, axis);
      const suffix = sign === 1 ? " справа" : " слева";
      contacts.push(
        {
          name: "Опора" + suffix,
          point: ankle,
          target: [sign * 36, floorY + 17, knee[2]],
        },
        {
          name: "Хват" + suffix,
          point: grip,
          target: advance(weight.frontPlate, axis, -20),
        },
      );
      return {
        hip,
        knee,
        ankle,
        shoulder,
        clavicle,
        elbow,
        ...weight,
        tip: advance(grip, axis, 25),
      };
    }
    const left = side(-1),
      right = side(1);
    const dynamics = getBicepsDynamics({ ...right, progress }, false);
    return {
      inclineCurl: {
        center,
        pitch,
        progress,
        left,
        right,
        contacts,
        angle,
        relativeTorque: dynamics.relativeTorque,
      },
    };
  },
  track: ({ inclineCurl }) => inclineCurl.right.tip,
});
