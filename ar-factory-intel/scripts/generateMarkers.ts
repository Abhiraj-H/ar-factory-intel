import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { markerSvg, markerTargets } from "../lib/markers.ts";

const outputDir = join(process.cwd(), "public", "markers");

await mkdir(outputDir, { recursive: true });
await Promise.all(
  markerTargets.map(({ targetId, code }) =>
    writeFile(join(outputDir, `${targetId}.svg`), markerSvg(code, targetId)),
  ),
);

console.log(`Generated ${markerTargets.length} barcode markers in public/markers`);
