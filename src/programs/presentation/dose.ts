import { t } from "../../preferences";
import type { ProgramSlot } from "../domain/programState";
export function dose(s: ProgramSlot) {
  const range = s.min
    ? String(s.min) +
      (s.max !== s.min ? "–" + s.max : "") +
      (s.load === "duration" ? t(" с", " s") : "")
    : "";
  return [
    range ? s.sets + " × " + range : t("Подходы ", "Sets ") + s.sets,
    s.sideBasis ? t("на сторону", "per side") : "",
    s.targetRir !== undefined ? "RIR " + s.targetRir : "",
    s.restSeconds ? t("пауза ", "rest ") + s.restSeconds + t(" с", " s") : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
