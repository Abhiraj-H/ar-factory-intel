import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { markerGrid, markerSvg, markerTargets } from "./markers.ts";

// Port of ARToolKit's get_matrix_code() (arPattGetID.c) for a 3x3 binarised image, so the
// test decodes markers exactly the way the tracker in the phone will.
const parity65Decoder = [
  0, -1, -1, 3, -1, 5, 6, -1, -1, 9, 10, -1, 12, -1, -1, 15,
  -1, 17, 18, -1, 20, -1, -1, 23, 24, -1, -1, 27, -1, 29, 30, -1,
  -1, 1, 2, -1, 4, -1, -1, 7, 8, -1, -1, 11, -1, 13, 14, -1,
  16, -1, -1, 19, -1, 21, 22, -1, -1, 25, 26, -1, 28, -1, -1, 31,
];

function decode(grid: boolean[][]) {
  const size = 3;
  const data = grid.flat().map(Number);
  const corners = [0, (size - 1) * size, size * size - 1, size - 1];
  const dirCode = corners.map((corner) => data[corner]);
  const dir = [0, 1, 2, 3].find((i) => dirCode[i] === 1 && dirCode[(i + 1) % 4] === 1 && dirCode[(i + 2) % 4] === 0);
  if (dir === undefined) return -1;
  let raw = 0;
  const read = (i: number, j: number) => { raw = (raw << 1) | data[j * size + i]; };
  const last = size - 1;
  if (dir === 0) {
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === last)) continue;
      read(i, j);
    }
  } else if (dir === 1) {
    for (let i = 0; i < size; i++) for (let j = last; j >= 0; j--) {
      if ((i === 0 && j === last) || (i === last && j === last) || (i === last && j === 0)) continue;
      read(i, j);
    }
  } else if (dir === 2) {
    for (let j = last; j >= 0; j--) for (let i = last; i >= 0; i--) {
      if ((i === last && j === last) || (i === last && j === 0) || (i === 0 && j === 0)) continue;
      read(i, j);
    }
  } else {
    for (let i = last; i >= 0; i--) for (let j = 0; j < size; j++) {
      if ((i === last && j === 0) || (i === 0 && j === 0) || (i === 0 && j === last)) continue;
      read(i, j);
    }
  }
  return parity65Decoder[raw];
}

const rotate = (grid: boolean[][]) => grid.map((row, y) => row.map((_, x) => grid[2 - x][y]));

describe("barcode markers", () => {
  it("assigns every target a distinct code", () => {
    const codes = markerTargets.map((target) => target.code);
    assert.equal(new Set(codes).size, codes.length);
  });

  for (const { targetId, code } of markerTargets) {
    it(`${targetId} decodes as code ${code} at every rotation`, () => {
      let grid = markerGrid(code);
      for (let turn = 0; turn < 4; turn++) {
        assert.equal(decode(grid), code, `rotation ${turn * 90}°`);
        grid = rotate(grid);
      }
    });
  }

  it("ships printable tags that match the generator (run scripts/generateMarkers.ts after changes)", () => {
    for (const { targetId, code } of markerTargets) {
      const file = readFileSync(new URL(`../public/markers/${targetId}.svg`, import.meta.url), "utf8");
      assert.equal(file, markerSvg(code, targetId), targetId);
    }
  });

  it("rejects any single misread cell instead of decoding another machine", () => {
    for (const { code } of markerTargets) {
      const grid = markerGrid(code);
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
        const flipped = grid.map((row) => [...row]);
        flipped[y][x] = !flipped[y][x];
        const result = decode(flipped);
        assert.ok(result === -1 || result === undefined || result === code, `code ${code} cell ${y},${x} read as ${result}`);
      }
    }
  });
});
