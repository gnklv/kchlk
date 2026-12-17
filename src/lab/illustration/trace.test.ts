import { expect, it } from "vitest";
import { trace } from "./trace";

function contours(rows: string[]) {
  return trace(
    Uint8Array.from(rows.join(""), Number),
    rows[0]!.length,
    rows.length,
    1,
    0,
    0,
  );
}

it("keeps a one-pixel island at the requested viewBox origin and scale", () => {
  const labels = new Uint8Array([255]);
  const path = trace(labels, 1, 1, 2, -2, 3).get(255);
  expect(path).toBe(
    "M-2 3.25Q-2 3 -1.75 3Q-1.5 3 -1.5 3.25Q-1.5 3.5 -1.75 3.5Q-2 3.5 -2 3.25Z",
  );
  expect(labels[0]).toBe(255);
});

it("keeps diagonally touching regions separate for either color", () => {
  const paths = contours(["12", "21"]);
  expect(paths.size).toBe(2);
  for (const path of paths.values()) expect(path).toMatch(/^M[^Z]+ZM[^Z]+Z$/);
});

it("closes the outer ring, hole and inner island for evenodd fill", () => {
  const paths = contours(["11111", "12221", "12121", "12221", "11111"]);
  expect(paths.get(1)?.match(/Z/g)).toHaveLength(3);
  expect(paths.get(2)?.match(/Z/g)).toHaveLength(2);
  expect(contours(["111", "101", "111"]).get(1)?.match(/M/g)).toHaveLength(2);
});

it("simplifies long runs and omits the background", () => {
  const labels = new Uint8Array(780 * 948);
  expect(trace(labels, 780, 948, 2, -195, -237).size).toBe(0);
  labels.fill(3);
  const d = trace(labels, 780, 948, 2, -195, -237).get(3)!;
  expect(d.match(/Q/g)).toHaveLength(4);
  expect(d).toContain("Q195 237 ");
  expect(d).not.toMatch(/NaN|Infinity/);
});

it("rejects an incomplete label grid or invalid scale", () => {
  expect(() => trace(new Uint8Array(1), 2, 2, 1, 0, 0)).toThrow(RangeError);
  expect(() => trace(new Uint8Array(1), 1, 1, 0, 0, 0)).toThrow(RangeError);
});

it("fits a smooth outline instead of following individual pixel steps", () => {
  const n = 100;
  const labels = Uint8Array.from({ length: n * n }, (_, i) =>
    Math.hypot((i % n) - 50, Math.floor(i / n) - 50) < 42 ? 1 : 0,
  );
  const d = trace(labels, n, n, 2, 0, 0).get(1)!;
  expect(d.match(/Q/g)!.length).toBeLessThan(48);
  expect(d).not.toMatch(/NaN|Infinity/);
  expect(d.endsWith("Z")).toBe(true);
});
