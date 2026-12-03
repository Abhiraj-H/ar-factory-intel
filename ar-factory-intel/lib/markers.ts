// AR.js barcode markers using ARToolKit's 3x3 parity matrix code (AR_MATRIX_CODE_3x3_PARITY65).
// The parity bit means a single misread cell is rejected instead of decoding as another machine.

export const PLANT_MARKER_ID = "PLANT";

export type MarkerTarget = { targetId: string; code: number };

export const markerTargets: MarkerTarget[] = [
  ...Array.from({ length: 10 }, (_, index) => ({
    targetId: `MACHINE-${String(index + 1).padStart(2, "0")}`,
    code: index + 1,
  })),
  { targetId: PLANT_MARKER_ID, code: 16 },
];

export const markerCodeFor = (targetId: string) =>
  markerTargets.find((target) => target.targetId === targetId)?.code;

export const targetForCode = (code: number) =>
  markerTargets.find((target) => target.code === code)?.targetId;

// arPattGetID.c parity65EncoderTable: the raw 6-bit value printed for each of the 32 codes.
const parity65Encoder = [
  0, 33, 34, 3, 36, 5, 6, 39, 40, 9, 10, 43, 12, 45, 46, 15,
  48, 17, 18, 51, 20, 53, 54, 23, 24, 57, 58, 27, 60, 29, 30, 63,
];

// The six data cells in the order ARToolKit reads them for an unrotated marker,
// skipping the three orientation corners (top-left, bottom-left, bottom-right).
const dataCells: [row: number, col: number][] = [
  [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 1],
];

/** 3x3 grid for a code, true = black. Rows top to bottom. */
export function markerGrid(code: number): boolean[][] {
  const raw = parity65Encoder[code];
  if (raw === undefined) throw new Error(`Marker code ${code} is outside 0-31`);
  // Orientation corners: top-left and bottom-left black, bottom-right white.
  const grid = [
    [true, false, false],
    [false, false, false],
    [true, false, false],
  ];
  dataCells.forEach(([row, col], bit) => {
    grid[row][col] = Boolean(raw & (1 << (dataCells.length - 1 - bit)));
  });
  return grid;
}

/**
 * Marker SVG on a 16-unit integer grid: 2-unit quiet zone, 3-unit black border, 3x3 code of
 * 2-unit cells. The code area is half the black square, matching AR.js patternRatio 0.5. The
 * white cells are one path, so no anti-aliasing seams appear between neighbouring cells.
 */
export function markerSvg(code: number, label: string) {
  const whiteCells = markerGrid(code)
    .flatMap((row, y) => row.map((black, x) => (black ? "" : `M${5 + x * 2} ${5 + y * 2}h2v2h-2z`)))
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges" role="img" aria-label="${label} AR marker"><rect width="16" height="16" fill="#fff"/><rect x="2" y="2" width="12" height="12" fill="#000"/><path d="${whiteCells}" fill="#fff"/></svg>\n`;
}
