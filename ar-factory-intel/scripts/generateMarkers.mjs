import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const outputDir = join(process.cwd(), "public", "markers");
const size = 16;

function randomGrid(seed) {
  let state = seed * 2654435761;
  const coarse = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      coarse[y][x] = (state >>> 0) % 100 > 46 ? 255 : 0;
    }
  }

  // Fixed asymmetric orientation anchors plus a 3-bit machine code.
  coarse[0][0] = 255; coarse[0][1] = 255; coarse[1][0] = 255; coarse[1][1] = 0;
  coarse[0][6] = 0; coarse[0][7] = 255; coarse[1][6] = 0; coarse[1][7] = 0;
  coarse[6][0] = 255; coarse[6][1] = 0; coarse[7][0] = 0; coarse[7][1] = 255;
  coarse[7][5] = seed & 1 ? 255 : 0;
  coarse[7][6] = seed & 2 ? 255 : 0;
  coarse[7][7] = seed & 4 ? 255 : 0;

  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => coarse[Math.floor(y / 2)][Math.floor(x / 2)]),
  );
}

function rotateCounterClockwise(grid) {
  return grid.map((row, y) => row.map((_, x) => grid[x][size - 1 - y]));
}

function patternFile(grid) {
  const orientations = [grid];
  for (let index = 1; index < 4; index += 1) {
    orientations.push(rotateCounterClockwise(orientations[index - 1]));
  }
  return orientations
    .map((orientation) =>
      [0, 1, 2]
        .map(() => orientation.map((row) => row.map((value) => String(value).padStart(3)).join(" ")).join("\n"))
        .join("\n"),
    )
    .join("\n\n") + "\n";
}

function markerSvg(grid, machineId) {
  const cells = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      cells.push(`<rect x="${192 + x * 16}" y="${192 + y * 16}" width="16" height="16" fill="${grid[y][x] ? "#fff" : "#000"}"/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" role="img" aria-label="${machineId} AR marker">
  <rect width="640" height="640" fill="#fff"/>
  <rect x="64" y="64" width="512" height="512" fill="#000"/>
  <rect x="192" y="192" width="256" height="256" fill="#fff"/>
  ${cells.join("\n  ")}
</svg>\n`;
}

await mkdir(outputDir, { recursive: true });
for (let number = 1; number <= 8; number += 1) {
  const machineId = `MACHINE-${String(number).padStart(2, "0")}`;
  const grid = randomGrid(number);
  await Promise.all([
    writeFile(join(outputDir, `${machineId}.patt`), patternFile(grid)),
    writeFile(join(outputDir, `${machineId}.svg`), markerSvg(grid, machineId)),
  ]);
}

console.log("Generated 8 unique AR markers in public/markers");
