import type { ExerciseId } from "../../exercises/library";
import type {
  Gear,
  Manifest,
  PlanningObjective,
  LoadBasis,
} from "../../exercises/library/manifest";
import type { TrainingPreferences } from "../../profile/profile";
import type { SetSide } from "../../training/log";

export type Capability = Gear | Manifest["supports"][number];
export type Inventory = Readonly<
  Partial<Record<Capability, "available" | "absent" | "unknown">>
>;
export type Candidate = {
  id: ExerciseId;
  family: string;
  revision: number;
  approvedFor: readonly PlanningObjective[] | null;
  requirements: readonly Capability[];
  load: LoadBasis;
  sideBasis?: Manifest["sideBasis"];
  playable: boolean;
};
export type Request = {
  preferences: Readonly<
    Pick<TrainingPreferences, "level" | "goal" | "priority" | "days"> & {
      minutes: number;
    }
  >;
  inventory: Inventory;
  catalog: readonly Candidate[];
  excluded?: readonly ExerciseId[];
  // Prevalidated against the current setup and measurement basis by the caller.
  comparableHistory?: readonly ExerciseId[];
};

export type TargetSet = {
  role: "work";
  side?: SetSide;
  restAfterSeconds: number;
  target: { unit: "reps" | "seconds"; min: number; max: number };
};
export type PlannedSlot = {
  slotId: string;
  objective: PlanningObjective;
  exerciseId: ExerciseId;
  revision: number;
  load: LoadBasis;
  sideBasis?: Manifest["sideBasis"];
  sets: TargetSet[];
  reason: "comparable-history" | "setup-fit";
  requirements: readonly Capability[];
};
export type PlannedDay = {
  dayId: string;
  slots: PlannedSlot[];
  estimatedSeconds: number;
};
export type Week = {
  templateId: string;
  templateVersion: number;
  ruleVersion: string;
  days: PlannedDay[];
};

export type Blocker =
  | { code: "unreviewed" }
  | { code: "unsupported-schedule" | "no-compatible-variant" }
  | {
      code: "unplayable" | "unsupported-log" | "excluded";
      exerciseId: ExerciseId;
    }
  | { code: "missing-setup"; exerciseId: ExerciseId; missing: Capability[] }
  | {
      code: "confirm-capability";
      capability: Capability;
      exerciseId: ExerciseId;
    }
  | { code: "time-limit"; requiredSeconds: number; availableSeconds: number };
export type Issue = { location: string; cause: Blocker; ruleVersion: string };
export type Preview =
  | { kind: "ready"; week: Week; warnings: Issue[] }
  | { kind: "needs-input" | "blocked"; issues: [Issue, ...Issue[]] };
