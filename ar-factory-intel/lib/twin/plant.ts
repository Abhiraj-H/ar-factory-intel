import type * as ThreeModule from "three";
import { lineFlow, lineIds, specFor, utilityIds } from "../plant.ts";
import { machineById } from "../sim/engine.ts";
import type { PlantState } from "../sim/engine.ts";
import { Kit } from "./kit.ts";
import type { Three } from "./kit.ts";
import { drawMiniTag, plateFont } from "./label.ts";
import { createTwin } from "./twin.ts";
import type { TwinInstance } from "./twin.ts";

export const MINI_SCALE = 0.34;
const LINE_SPACING = 0.44;
const MACHINE_PITCH = 0.54;
const CONVEYOR_Y = 0.05;
const PART_SIZE = 0.03;

export const plantLayout = lineIds.map((line, lineIndex) => ({
  line,
  z: (lineIndex - (lineIds.length - 1) / 2) * LINE_SPACING,
  machines: lineFlow[line].map((machineId, index, flow) => ({
    machineId,
    x: (index - (flow.length - 1) / 2) * MACHINE_PITCH,
  })),
}));

/** Utilities stand in the corner beside the shortest line, clear of its pallet. */
export const utilityLayout = utilityIds.map((machineId, index) => ({ machineId, x: 1.0, z: (lineIds.length - 1) / 2 * LINE_SPACING - index * 0.4 }));
const FLOOR_WIDTH = 2.7;

type Queue = { parts: ThreeModule.Mesh[]; from: number; to: number; z: number; line: string; index: number };

export type PlantInstance = {
  object: ThreeModule.Group;
  minis: { machineId: string; twin: TwinInstance; tag: ThreeModule.Sprite; canvas: HTMLCanvasElement; hit: ThreeModule.Object3D }[];
  tick(plant: PlantState, fraction: number, time: number, dt: number): void;
  pick(raycaster: ThreeModule.Raycaster): string | null;
};

/** A line sign painted on the floor at the head of each line: a black square with its letter. */
function lineSign(T: Three, letter: string, font: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#1b1d1c";
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = "#eff1ec";
  context.font = `700 92px ${font}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(letter, 64, 70);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  // Unlit and lifted clear of the floor, so neither shadow acne nor depth fighting breaks it up.
  const mesh = new T.Mesh(
    new T.PlaneGeometry(0.11, 0.11),
    new T.MeshBasicMaterial({ map: texture, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function createPlantModel(T: Three): PlantInstance {
  const kit = new Kit(T);
  const { p } = kit;
  const object = new T.Group();
  const font = plateFont();

  const floor = kit.box(object, FLOOR_WIDTH, 0.02, 1.5, new T.MeshStandardMaterial({ color: 0xaeb2ab, roughness: 0.9 }), 0, -0.01, 0);
  floor.castShadow = false;
  const laneMaterial = new T.MeshStandardMaterial({ color: 0xe0a40f, roughness: 0.7 });
  const sun = new T.DirectionalLight(0xffffff, 1.35);
  sun.position.set(0.8, 1.8, 1.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.2, bottom: -1.2, near: 0.1, far: 5 });
  sun.shadow.bias = -0.0006;
  sun.target = object;
  object.add(sun);

  const minis: PlantInstance["minis"] = [];
  const queues: Queue[] = [];
  const pallets: { line: string; boxes: ThreeModule.Mesh[] }[] = [];
  const partMaterial = { A: p.partMetal, B: p.partPlastic, C: p.steel } as const;

  for (const lane of plantLayout) {
    const first = lane.machines[0].x;
    const last = lane.machines[lane.machines.length - 1].x;
    for (const edge of [-0.19, 0.19]) {
      const strip = kit.box(object, last - first + 0.95, 0.002, 0.012, laneMaterial, (first + last) / 2, 0.001, lane.z + edge);
      strip.castShadow = false;
    }
    const sign = lineSign(T, lane.line, font);
    sign.position.set(first - 0.36, 0.008, lane.z - 0.11);
    object.add(sign);

    // Raw stock rack at the head of the line.
    const rack = kit.group(object, first - 0.36, 0, lane.z + 0.06);
    kit.box(rack, 0.1, 0.012, 0.1, p.dark, 0, 0.006, 0);
    for (let i = 0; i < 4; i++) kit.box(rack, 0.035, 0.03, 0.035, partMaterial[lane.line], -0.02 + (i % 2) * 0.04, 0.03, -0.02 + Math.floor(i / 2) * 0.04);

    // Pallet of finished goods at the end; it fills as the line ships.
    const pallet = kit.group(object, last + 0.38, 0, lane.z);
    kit.box(pallet, 0.14, 0.02, 0.14, p.cardboard, 0, 0.01, 0);
    const boxes = Array.from({ length: 12 }, (_, i) =>
      kit.box(pallet, 0.05, 0.04, 0.05, p.cardboard, -0.035 + (i % 2) * 0.07, 0.042 + Math.floor(i / 4) * 0.042, -0.035 + (Math.floor(i / 2) % 2) * 0.07),
    );
    pallets.push({ line: lane.line, boxes });

    lane.machines.forEach(({ machineId, x }, index) => {
      const spec = specFor(machineId);
      if (!spec) return;
      const twin = createTwin(T, spec.kind, { mini: true });
      twin.object.scale.setScalar(MINI_SCALE);
      twin.object.position.set(x, 0, lane.z);
      object.add(twin.object);
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 80;
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      const tag = new T.Sprite(new T.SpriteMaterial({ map: texture, depthTest: false }));
      tag.scale.set(0.075, 0.047, 1);
      tag.position.set(x, twin.model.height * MINI_SCALE + 0.09, lane.z);
      tag.renderOrder = 5;
      object.add(tag);
      // An invisible box per machine makes taps easy to land on a small model.
      const hit = new T.Mesh(new T.BoxGeometry(0.34, 0.4, 0.34), new T.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, 0.2, lane.z);
      hit.userData.machineId = machineId;
      object.add(hit);
      minis.push({ machineId, twin, tag, canvas, hit });

      if (index < lane.machines.length - 1) {
        const from = x + 0.17;
        const to = lane.machines[index + 1].x - 0.17;
        const conveyor = kit.box(object, to - from + 0.04, 0.025, 0.06, p.dark, (from + to) / 2, CONVEYOR_Y - 0.0125, lane.z);
        conveyor.castShadow = false;
        const parts = Array.from({ length: 8 }, () => {
          const part = kit.box(object, PART_SIZE, PART_SIZE, PART_SIZE, partMaterial[lane.line], from, CONVEYOR_Y + PART_SIZE / 2, lane.z);
          part.visible = false;
          return part;
        });
        queues.push({ parts, from, to, z: lane.z, line: lane.line, index });
      }
    });
  }

  // Plant utilities: placed on their own, with no conveyor or pallet.
  for (const { machineId, x, z } of utilityLayout) {
    const spec = specFor(machineId);
    if (!spec) continue;
    const twin = createTwin(T, spec.kind, { mini: true });
    twin.object.scale.setScalar(MINI_SCALE);
    twin.object.position.set(x, 0, z);
    object.add(twin.object);
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 80;
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    const tag = new T.Sprite(new T.SpriteMaterial({ map: texture, depthTest: false }));
    tag.scale.set(0.075, 0.047, 1);
    tag.position.set(x, twin.model.height * MINI_SCALE + 0.09, z);
    tag.renderOrder = 5;
    object.add(tag);
    const hit = new T.Mesh(new T.BoxGeometry(0.34, 0.4, 0.34), new T.MeshBasicMaterial({ visible: false }));
    hit.position.set(x, 0.2, z);
    hit.userData.machineId = machineId;
    object.add(hit);
    minis.push({ machineId, twin, tag, canvas, hit });
  }

  let tagClock = 0;
  return {
    object,
    minis,
    tick(plant, fraction, time, dt) {
      for (const mini of minis) {
        const machine = machineById(plant, mini.machineId);
        if (!machine) continue;
        let progress = machine.progress;
        if (machine.state === "running") {
          progress += (fraction * machine.speed) / machine.spec.cycleTime;
          if (progress > 1) progress -= 1;
        }
        mini.twin.tick({ machine, progress, time, dt, highlight: null, lockedOut: machine.state === "maintenance" });
      }
      // Buffers: parts queue from the downstream end and glide into place as they arrive or move on.
      for (const queue of queues) {
        const count = Math.min(queue.parts.length, plant.buffers[queue.line as keyof typeof plant.buffers][queue.index] ?? 0);
        queue.parts.forEach((part, slot) => {
          const target = queue.to - slot * (PART_SIZE + 0.004);
          if (slot < count) {
            if (!part.visible) {
              part.visible = true;
              part.position.x = queue.from;
            }
            part.position.x += (target - part.position.x) * Math.min(1, dt * 5);
          } else {
            part.visible = false;
          }
        });
      }
      for (const pallet of pallets) {
        const shipped = plant.shipped[pallet.line as keyof typeof plant.shipped];
        const filled = Math.floor(shipped / 25) % (pallet.boxes.length + 1);
        pallet.boxes.forEach((box, index) => (box.visible = index < filled));
      }
      tagClock += dt;
      if (tagClock > 0.5) {
        tagClock = 0;
        for (const mini of minis) {
          const machine = machineById(plant, mini.machineId);
          if (!machine) continue;
          drawMiniTag(mini.canvas, machine, font);
          ((mini.tag.material as ThreeModule.SpriteMaterial).map as ThreeModule.Texture).needsUpdate = true;
        }
      }
    },
    pick(raycaster) {
      const hits = raycaster.intersectObjects(minis.map((mini) => mini.hit), false);
      return (hits[0]?.object.userData.machineId as string | undefined) ?? null;
    },
  };
}
