// A planned day is a civil date. UTC arithmetic avoids shifting it across DST boundaries.
export type PlannedDate = { date: string; zone: string; weekdays?: number[] };
export function validWeekdays(days: number[]) {
  return (
    Array.isArray(days) &&
    days.length > 0 &&
    days.length <= 7 &&
    new Set(days).size === days.length &&
    days.every((n) => Number.isInteger(n) && n >= 0 && n < 7)
  );
}
export function validPlannedDate(value: PlannedDate) {
  if (
    !value ||
    typeof value.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value.date) ||
    typeof value.zone !== "string" ||
    !value.zone.trim() ||
    value.zone.length > 128 ||
    (value.weekdays !== undefined && !validWeekdays(value.weekdays))
  )
    return false;
  const d = new Date(value.date + "T00:00:00Z");
  return (
    Number.isFinite(d.getTime()) &&
    d.getUTCFullYear() > 0 &&
    d.toISOString().slice(0, 10) === value.date
  );
}
export function localDate(now: Date) {
  return [
    now.getFullYear().toString().padStart(4, "0"),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shiftDate(date: string, by: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}
export function shiftMonth(date: string, by: number) {
  const d = new Date(date.slice(0, 7) + "-01T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 10);
}
export function monthGrid(date: string) {
  const d = new Date(shiftMonth(date, 0) + "T00:00:00Z");
  const offset = (d.getUTCDay() + 6) % 7;
  d.setUTCMonth(d.getUTCMonth() + 1, 0);
  return { offset, count: d.getUTCDate() };
}

export function completionDate(at: number, zone?: string) {
  const instant = new Date(at);
  if (zone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: zone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(instant);
      return ["year", "month", "day"]
        .map((key) => parts.find((part) => part.type === key)!.value)
        .join("-");
    } catch {
      // An imported time zone may be unavailable on this device.
    }
  }
  return localDate(instant);
}
