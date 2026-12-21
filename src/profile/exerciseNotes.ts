import { isExerciseId, type ExerciseId } from "../exercises/library";
import { needsStation, stationLabel } from "../training/results";
import type { Profile } from "./profile";

export type ExerciseNote = { id: ExerciseId; text: string };
export type StationKey = { id: ExerciseId; gymId?: string; station: string };
export type Setup = { seat: string; back: string; details: string };
export type MachineSetup = StationKey & Setup;

function key(s: StationKey) {
  return JSON.stringify([s.id, s.gymId, s.station]);
}
function filled(s: Setup) {
  return !!(s.seat || s.back || s.details);
}
function clean(value: unknown, max: number) {
  return (
    typeof value === "string" && value.length <= max && value === value.trim()
  );
}
export function validNotes(p: Profile) {
  const { exerciseNotes: notes = [], machineSetups: setups = [] } = p;
  return (
    Array.isArray(notes) &&
    notes.every(
      (n) => n && isExerciseId(n.id) && clean(n.text, 500) && !!n.text,
    ) &&
    new Set(notes.map((n) => n.id)).size === notes.length &&
    Array.isArray(setups) &&
    setups.every(
      (s) =>
        s &&
        isExerciseId(s.id) &&
        needsStation(s.id) &&
        (s.gymId === undefined || p.gyms?.some((g) => g.id === s.gymId)) &&
        clean(s.station, 48) &&
        !!s.station &&
        clean(s.seat, 32) &&
        clean(s.back, 32) &&
        clean(s.details, 250) &&
        filled(s),
    ) &&
    new Set(setups.map(key)).size === setups.length
  );
}
export function exerciseNotes(
  p: Profile,
  id: ExerciseId,
  gymId?: string,
  station?: string,
) {
  const stations =
    p.machineSetups?.filter((s) => s.id === id && s.gymId === gymId) ?? [];
  return {
    text: p.exerciseNotes?.find((n) => n.id === id)?.text ?? "",
    stations,
    setup: stations.find((s) => s.station === stationLabel(station)),
  };
}
export function withNotes(
  p: Profile,
  id: ExerciseId,
  text: string,
  machine?: MachineSetup,
): Profile {
  const exerciseNotes = p.exerciseNotes?.filter((n) => n.id !== id) ?? [];
  if (text.trim()) exerciseNotes.push({ id, text: text.trim() });
  const next = { ...p, exerciseNotes };
  if (machine) {
    const setup = {
      ...machine,
      id,
      station: machine.station.trim(),
      seat: machine.seat.trim(),
      back: machine.back.trim(),
      details: machine.details.trim(),
    };
    next.machineSetups =
      p.machineSetups?.filter((s) => key(s) !== key(setup)) ?? [];
    if (filled(setup)) next.machineSetups.push(setup);
  }
  return next;
}
