import { effectScope, nextTick, shallowReactive } from "vue";
import { it, expect, vi, onTestFinished } from "vitest";
import { localDate, shiftDate } from "../domain/calendar";
import { emptyJournal } from "../../training/log";
import { applyProgram, type ProgramInput } from "../domain/program";
import { useProgramNavigation } from "./useProgramNavigation";

const input: ProgramInput = {
  name: "Plan",
  days: [
    { slots: [{ exerciseId: "barbellBenchPress", sets: 2, restSeconds: 90 }] },
  ],
};
function setup() {
  let n = 0;
  const state = applyProgram(
    emptyJournal(),
    { kind: "save", input },
    () => String(++n),
    1,
  )!.programs!;
  const props = shallowReactive({ state, disabled: false });
  const view = {
    open: vi.fn(),
    close: vi.fn(),
    focusScreen: vi.fn(),
    backInCycle: vi.fn(() => false),
    confirm: vi.fn(() => true),
  };
  const dispatch = vi.fn();
  const scope = effectScope();
  onTestFinished(() => scope.stop());
  const nav = scope.run(() => useProgramNavigation(props, dispatch, view))!;
  const version = state.versions[0]!;
  const revise = () => {
    props.state = {
      ...state,
      versions: [version, { ...version, revisionId: "new", version: 2 }],
    };
  };
  return { nav, dispatch, view, props, version, revise };
}
it("blocks stale edits when another tab replaces the active revision", async () => {
  const { nav, dispatch, revise } = setup();
  nav.navigate("edit");
  revise();
  await nextTick();
  expect(nav.stale.value).toBe(true);
  nav.save(input);
  expect(dispatch).not.toHaveBeenCalled();
  expect(nav.screen.value).toBe("edit");
});
it("waits for a committed revision to leave the editor", async () => {
  const { nav, dispatch, version, revise } = setup();
  nav.navigate("edit");
  nav.save(input);
  expect(dispatch).toHaveBeenCalledWith({
    kind: "save",
    input,
    baseId: version.revisionId,
  });
  expect(nav.screen.value).toBe("edit");
  revise();
  await nextTick();
  expect(nav.screen.value).toBe("plan");
});
it("keeps identifiers within a program and clears them when restoring another program", () => {
  const { nav, version, revise, dispatch } = setup();
  revise();
  nav.navigate("versions");
  nav.restore(version);
  const day = version.days[0]!;
  expect(dispatch.mock.calls[0]![0]).toMatchObject({
    baseId: "new",
    input: {
      days: [{ dayId: day.dayId, slots: [{ slotId: day.slots[0]!.slotId }] }],
    },
  });
  nav.restore({ ...version, programId: "other" });
  expect(dispatch.mock.calls[1]![0]).toMatchObject({
    baseId: undefined,
    input: { days: [{ dayId: undefined, slots: [{ slotId: undefined }] }] },
  });
});
it("returns through calendar and cycle subviews before closing the panel", () => {
  const { nav, view } = setup();
  nav.showFromHome("calendar", "day");
  nav.navigate("auto");
  nav.close();
  expect(nav.screen.value).toBe("calendar");
  expect(nav.initial.value).toBe("day");
  nav.close();
  expect(nav.screen.value).toBe("plan");
  nav.navigate("next");
  view.backInCycle.mockReturnValueOnce(true);
  nav.close();
  expect(nav.screen.value).toBe("next");
  nav.close();
  expect(view.close).not.toHaveBeenCalled();
  nav.close();
  expect(view.close).toHaveBeenCalledOnce();
});
it("honors declined discard, skip and cancel confirmations", () => {
  const { nav, view, dispatch } = setup();
  view.confirm.mockReturnValue(false);
  nav.navigate("edit");
  nav.close();
  expect(nav.screen.value).toBe("edit");
  nav.changeDay("skip", "day");
  nav.changeDay("cancel", "day");
  expect(dispatch).not.toHaveBeenCalled();
});

it("retains total curl counts when restoring a pre-arm version as another plan", () => {
  const { nav, version, dispatch } = setup();
  const old = version.days[0]!.slots[0]!;
  old.exerciseId = "dumbbellBicepsCurl";
  old.load = "perDumbbell";
  nav.restore({ ...version, programId: "other" });
  let seq = 0;
  const saved = applyProgram(
    emptyJournal(),
    dispatch.mock.calls[0]![0],
    () => String(++seq),
    1,
  )!;
  expect(
    saved.programs!.versions[0]!.days[0]!.slots[0]!.sideBasis,
  ).toBeUndefined();
});

it.each([undefined, -1, 0])(
  "starts undated, overdue and current sessions in one action (%s)",
  (offset) => {
    const { nav, props, dispatch } = setup();
    const day = props.state.occurrences[0]!;
    if (offset !== undefined)
      day.plannedDate = {
        date: shiftDate(localDate(new Date()), offset),
        zone: "UTC",
      };
    nav.changeDay("start", day.id);
    expect(nav.pendingStart.value).toBeUndefined();
    expect(dispatch).toHaveBeenCalledWith({
      kind: "start",
      occurrenceId: day.id,
    });
  },
);
it("requires explicit consent for a future date and rejects a changed booking", () => {
  const { nav, props, dispatch, view } = setup();
  const day = props.state.occurrences[0]!;
  day.plannedDate = { date: shiftDate(localDate(new Date()), 3), zone: "UTC" };
  const request = () => nav.changeDay("start", day.id);
  request();
  expect(nav.pendingStart.value?.date).toBe(day.plannedDate.date);
  nav.dismissStart();
  expect(view.close).not.toHaveBeenCalled();
  request();
  day.plannedDate.date = shiftDate(day.plannedDate.date, 1);
  nav.confirmStart();
  expect(dispatch).not.toHaveBeenCalled();
  request();
  nav.confirmStart();
  nav.confirmStart();
  expect(dispatch).toHaveBeenCalledExactlyOnceWith({
    kind: "start",
    occurrenceId: day.id,
  });
});

it("offers scheduling only for undated workouts without an active session", () => {
  const { nav, props } = setup();
  expect(nav.canSchedule.value).toBe(true);
  const state = props.state;
  const [day] = state.occurrences;
  props.state = {
    ...state,
    occurrences: [
      { ...day!, plannedDate: { date: "2027-01-15", zone: "UTC" } },
    ],
  };
  expect(nav.canSchedule.value).toBe(false);
  props.state = {
    ...state,
    occurrences: [day!, { ...day!, id: "other", status: "running" }],
  };
  expect(nav.canSchedule.value).toBe(false);
});
it("preserves the selected length and offers dates only after the save is committed", async () => {
  const { nav, props, dispatch } = setup();
  nav.navigate("new");
  nav.save({ ...input, blockWeeks: 6 });
  expect(nav.justSaved.value).toBe(false);
  expect(dispatch.mock.calls[0]![0].input.blockWeeks).toBe(6);
  const original = props.state;
  let n = 0;
  const next = applyProgram(
    { ...emptyJournal(), programs: original },
    dispatch.mock.calls[0]![0],
    () => "fresh" + ++n,
    Date.now(),
  )!;
  props.state = next.programs!;
  await nextTick();
  expect(nav.active.value?.block?.weeks).toBe(6);
  expect(nav.justSaved.value).toBe(true);
  expect(nav.canSchedule.value).toBe(true);
  nav.navigate("auto");
  nav.close();
  expect(nav.screen.value).toBe("plan");
  expect(nav.justSaved.value).toBe(false);
  expect(nav.schedule.value.every((o) => !o.plannedDate)).toBe(true);
  expect(dispatch).toHaveBeenCalledOnce();
});

it.each(["report", "next"] as const)(
  "returns from %s directly to its home origin",
  (screen) => {
    const { nav, view } = setup();
    nav.showFromHome(screen);
    nav.close();
    expect(view.close).toHaveBeenCalledOnce();
  },
);
it("offers dates after repeating the same revision from the next-cycle review", async () => {
  const { nav, props } = setup();
  const state = props.state;
  props.state = { ...state, occurrences: [] };
  await nextTick();
  nav.showFromHome("next");
  props.state = state;
  await nextTick();
  expect(nav.screen.value).toBe("plan");
  expect(nav.justSaved.value).toBe(true);
  expect(nav.canSchedule.value).toBe(true);
  nav.navigate("auto");
  expect(nav.justSaved.value).toBe(false);
});

it.each([
  "report",
  "next",
  "edit",
  "new",
  "versions",
  "calendar",
  "auto",
] as const)("restores the %s trigger only on back navigation", (target) => {
  const { nav, view } = setup();
  nav.show();
  nav.navigate(target);
  expect(view.focusScreen).toHaveBeenLastCalledWith(undefined);
  nav.close();
  expect(nav.screen.value).toBe("plan");
  expect(view.focusScreen).toHaveBeenLastCalledWith(target);
});
it("returns through the auto schedule and calendar triggers in order", () => {
  const { nav, view } = setup();
  nav.calendar("day");
  nav.navigate("auto");
  nav.close();
  expect(view.focusScreen).toHaveBeenLastCalledWith("auto");
  nav.close();
  expect(view.focusScreen).toHaveBeenLastCalledWith("calendar");
});
