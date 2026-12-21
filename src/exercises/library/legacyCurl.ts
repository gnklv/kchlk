// Before arm selection the journal recorded one result per set without a side.
export const singleArmCurl = "dumbbellBicepsCurl";
export function legacyCurlSlot(slot: {
  exerciseId: string;
  load?: string;
  sideBasis?: string;
}) {
  return (
    slot.exerciseId === singleArmCurl &&
    slot.load === "perDumbbell" &&
    slot.sideBasis === undefined
  );
}
export function unassignedCurl(attempt: { exerciseId: string; side?: string }) {
  return attempt.exerciseId === singleArmCurl && attempt.side === undefined;
}
