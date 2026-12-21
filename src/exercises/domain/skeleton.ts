import type { MovementPose } from "./movements";
import { createTorso, standingLeg, restingLeftArm } from "./body";
import type { Point3 } from "./geometry";
import type { getFigureProportions } from "./proportions";

type Shape = ReturnType<typeof getFigureProportions>;

// The curl supplies only the moving arm. Complete the skeleton with the
// same standing landmarks for both rendering and inspection.
export function fullPose(frame: MovementPose, shape: Shape) {
  if ("rig" in frame) return frame.rig;
  if ("goblet" in frame) return frame.goblet;
  if ("lunge" in frame) return frame.lunge;
  if ("pullUp" in frame) return frame.pullUp;
  if ("hammer" in frame) return frame.hammer;
  if ("splitSquat" in frame) return frame.splitSquat;
  if ("seatedCurl" in frame) return frame.seatedCurl;
  if ("barCurl" in frame) return frame.barCurl;
  if ("standingPress" in frame) return frame.standingPress;
  if ("plank" in frame) return frame.plank;
  if ("fly" in frame) return frame.fly;
  if ("assisted" in frame) return frame.assisted;
  if ("straightArm" in frame) return frame.straightArm;
  if ("hack" in frame) return frame.hack;
  if ("bridge" in frame) return frame.bridge;
  if ("lowCable" in frame) return frame.lowCable;
  if ("dumbbellHinge" in frame) return frame.dumbbellHinge;
  if ("inclineCurl" in frame) return frame.inclineCurl;
  if ("seatedCalf" in frame) return frame.seatedCalf;
  if ("reverseFly" in frame) return frame.reverseFly;
  if ("sidePlank" in frame) return frame.sidePlank;
  if ("ezExtension" in frame) return frame.ezExtension;
  if ("ropeExtension" in frame) return frame.ropeExtension;
  if ("freeRow" in frame) return frame.freeRow;
  if ("sled" in frame) return frame.sled;
  if ("crunch" in frame) return frame.crunch;
  if ("legCurl" in frame) return frame.legCurl;
  if ("calfRaise" in frame) return frame.calfRaise;
  if ("pose" in frame) return frame.pose;
  if ("bench" in frame) return frame.bench;
  if ("thrust" in frame) return frame.thrust;
  if ("deadlift" in frame) return frame.deadlift;
  if ("cablePull" in frame) return frame.cablePull;
  if ("pushdown" in frame) return frame.pushdown;
  if ("legExtension" in frame) return frame.legExtension;
  if ("press" in frame) return frame.press;
  if ("raise" in frame) return frame.raise;

  const center: Point3 = [0, 0, 0];
  const { hipOffset, shoulderOffset, thighRadius } = shape;
  const left = createTorso(center, 0, shoulderOffset).shoulderGirdle(-1);
  return {
    center,
    pitch: 0,
    left: {
      ...standingLeg(-1, hipOffset),
      ...left,
      ...restingLeftArm(left.shoulder, hipOffset + thighRadius),
    },
    right: { ...standingLeg(1, hipOffset), ...frame.arm },
  };
}
