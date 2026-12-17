export function useCameraDrag(maxAngle: number) {
  let drag:
    | { pointer: number; startX: number; angle: number; width: number }
    | undefined;
  function start(event: PointerEvent, angle: number) {
    if (!event.isPrimary || event.button !== 0) return;
    const target = event.currentTarget as Element;
    target.setPointerCapture(event.pointerId);
    drag = {
      pointer: event.pointerId,
      startX: event.clientX,
      angle,
      width: target.getBoundingClientRect().width,
    };
  }
  function move(event: PointerEvent, update: (angle: number) => void) {
    if (drag?.pointer !== event.pointerId) return;
    const delta = event.clientX - drag.startX;

    update(
      Math.min(
        maxAngle,
        Math.max(0, Math.round(drag.angle + (delta * 135) / drag.width)),
      ),
    );
  }
  function finish(event: PointerEvent) {
    if (drag?.pointer === event.pointerId) drag = undefined;
  }
  return { start, move, finish };
}
