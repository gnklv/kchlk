import type { ExerciseId } from "../exercises/library";
import type { Journal, Session } from "./log";
export type Snapshot = {
  journal: Journal;
  revision: number;
  legacyChanged: boolean;
};
export type JournalWrite =
  | {
      kind: "draft";
      draft: Journal["draft"];
      readiness?: number;
      note?: string;
      live?: Journal["live"];
      programs?: Journal["programs"];
      completed?: Session;
    }
  | { kind: "note"; id: string; value: string | undefined }
  | { kind: "exertion"; id: string; value: number | undefined }
  | { kind: "favorite"; id: ExerciseId; selected: boolean }
  | { kind: "layout"; layout: Journal["layout"] };
export interface JournalRepository {
  read(): Promise<Snapshot>;
  commit(write: JournalWrite, expectedRevision: number): Promise<void>;
  subscribe(refresh: () => void): () => void;
  close(): void;
}
export class DraftConflict extends Error {}
export class InvalidLegacy extends Error {}
export class UpgradeBlocked extends Error {}
