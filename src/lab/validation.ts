import type { Point3 } from "../exercises/domain/geometry";
import type { InspectionPose } from "../exercises/domain/inspection";

// Errors are measured in model units, before camera projection.
const tolerance = 1e-6;

function distance(a: Point3, b: Point3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function check(id: "lengths" | "contacts" | "closure" | "finite") {
  return { id, error: 0, frame: 0, name: "", failed: false };
}

function record(
  result: ReturnType<typeof check>,
  error: number,
  frame: number,
  name: string,
) {
  const value = Number.isFinite(error) ? error : Infinity;
  if (value > result.error || !result.name) {
    result.error = value;
    result.frame = frame;
    result.name = name;
    result.failed = value > tolerance;
  }
}

export function validateCycle(
  sample: (cycle: number) => InspectionPose,
  frameCount: number,
) {
  if (!Number.isSafeInteger(frameCount) || frameCount < 1) {
    throw new RangeError("Expected a positive number of frame intervals");
  }
  const lengths = check("lengths");
  const contacts = check("contacts");
  const closure = check("closure");
  const finite = check("finite");
  const start: Point3[] = [];

  for (let frame = 0; frame <= frameCount; frame++) {
    let pose: InspectionPose;
    try {
      pose = sample(frame / frameCount);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      record(finite, 1, frame, "Поза недостижима");
      if (frame === 0 || frame === frameCount)
        record(closure, Infinity, frame, "Поза недостижима");
      continue;
    }

    // The inspector returns the same landmarks in the same order in each pose.
    let index = 0;
    function inspect(point: Point3, name: string) {
      if (!point.every(Number.isFinite)) record(finite, 1, frame, name);
      if (frame === 0) start.push([...point]);
      if (frame === frameCount) {
        const initial = start[index];
        record(
          closure,
          initial ? distance(initial, point) : Infinity,
          frame,
          name,
        );
      }
      index++;
    }
    pose.bones.forEach(([a, b], i) => {
      const name = `Сегмент ${i + 1}`;
      inspect(a, name);
      inspect(b, name);
    });
    for (const { name, a, b, expected } of pose.lengths) {
      inspect(a, name);
      inspect(b, name);
      if (!Number.isFinite(expected)) record(finite, 1, frame, name);
      record(lengths, Math.abs(distance(a, b) - expected), frame, name);
    }
    for (const { name, point, target } of pose.contacts) {
      inspect(point, name);
      inspect(target, name);
      record(contacts, distance(point, target), frame, name);
    }
    for (const { name, point, degrees } of pose.angles) {
      inspect(point, name);
      if (!Number.isFinite(degrees)) record(finite, 1, frame, name);
    }
    if (frame === frameCount && index !== start.length)
      record(closure, Infinity, frame, "Разное число точек");
  }
  return [lengths, contacts, closure, finite];
}
