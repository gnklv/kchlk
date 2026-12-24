import { locale } from "../../preferences";
export function formatPlanDate(
  date: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) {
  return new Date(date + "T00:00:00Z").toLocaleDateString(locale.value, {
    ...options,
    timeZone: "UTC",
  });
}

export function formatBlockDates(start: string, end: string) {
  const options: Intl.DateTimeFormatOptions | undefined =
    start.slice(0, 4) !== end.slice(0, 4)
      ? { day: "numeric", month: "short", year: "numeric" }
      : undefined;
  return formatPlanDate(start, options) + " – " + formatPlanDate(end, options);
}
