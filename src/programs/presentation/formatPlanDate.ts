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
