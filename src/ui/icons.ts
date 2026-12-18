export const icons = {
  play: "M6 4l14 8-14 8Z",
  pause: "M8 5v14M16 5v14",
  check: "M4 12l5 5L20 6",
  plus: "M12 4v16M4 12h16",
  reset: "M3 4v6h6M3 10a9 9 0 1 1 1 7",
  star: "M12 2l3 6.6 7.2.9-5.3 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7-5.3-5L9 8.6Z",
  workout: "M2 10v4m3-8v12m3-10v8m8-8v8m3-10v12m3-8v4M8 12h8",
  exercises: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  history: "M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2",
  copy: "M9 9h11v12H9zM15 6V3H4v12h2",
  light:
    "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  dark: "M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z",
  system: "M3 4h18v12H3zM12 16v4m-4 0h8",
};
export type IconName = keyof typeof icons;
