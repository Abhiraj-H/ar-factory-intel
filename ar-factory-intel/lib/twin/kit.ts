import type * as ThreeModule from "three";
import type { MachineRuntime } from "../sim/engine.ts";
import type { TwinAnchor } from "../sim/procedures.ts";

export type Three = typeof ThreeModule;
export type Object3D = ThreeModule.Object3D;
export type Group = ThreeModule.Group;
export type Mesh = ThreeModule.Mesh;
export type Material = ThreeModule.MeshStandardMaterial;

/** What a model needs each frame to animate itself. */
export type AnimFrame = {
  time: number;
  dt: number;
  /** Progress through the current part, 0 to 1, interpolated between simulation steps. */
  progress: number;
  running: boolean;
  machine: MachineRuntime;
};

export type TwinModel = {
  root: Group;
  anchors: Record<TwinAnchor, Object3D>;
  /** Materials that glow as the machine heats up. */
  hot: Material[];
  /** Where smoke rises from when the machine overheats. */
  smokeFrom: Object3D;
  /** Where sparks or chips fly from this frame, in model space, or null. */
  sparks?: () => { at: ThreeModule.Vector3; color: number; rate: number } | null;
  update(frame: AnimFrame): void;
  /** Footprint, for the floor marking around the machine. */
  footprint: [width: number, depth: number];
  height: number;
};

export function createPalette(T: Three) {
  const std = (color: number, roughness: number, metalness: number) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  return {
    // RAL 7035 light grey and 7012 basalt grey: the paint on most European machine tools.
    body: std(0xc8cbc5, 0.62, 0.08),
    bodyShade: std(0x9aa09b, 0.6, 0.12),
    dark: std(0x3a3e3d, 0.6, 0.25),
    steel: std(0xb7bdc0, 0.3, 0.85),
    rubber: std(0x1d1f1f, 0.9, 0),
    yellow: std(0xe0a40f, 0.48, 0.08),
    orange: std(0xd95f26, 0.42, 0.12),
    hose: std(0x2f5f9c, 0.55, 0.05),
    glass: new T.MeshStandardMaterial({
      color: 0xc4dbe2,
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
    partMetal: std(0xa4abae, 0.3, 0.8),
    partPlastic: std(0x2c62a6, 0.38, 0),
    cardboard: std(0xb98c58, 0.85, 0),
    screen: new T.MeshBasicMaterial({ color: 0x9fd0a6 }),
  };
}

export type Palette = ReturnType<typeof createPalette>;

const palettes = new WeakMap<Three, Palette>();
export const paletteFor = (T: Three) => {
  let palette = palettes.get(T);
  if (!palette) {
    palette = createPalette(T);
    palettes.set(T, palette);
  }
  return palette;
};

/** Small geometry helpers so model code reads like a parts list. */
export class Kit {
  readonly p: Palette;
  constructor(readonly T: Three) {
    this.p = paletteFor(T);
  }

  group(parent: Object3D, x = 0, y = 0, z = 0) {
    const group = new this.T.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }

  private place(mesh: Mesh, parent: Object3D, x: number, y: number, z: number) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /** Box centred on (x, y, z). */
  box(parent: Object3D, w: number, h: number, d: number, material: ThreeModule.Material, x = 0, y = 0, z = 0) {
    return this.place(new this.T.Mesh(new this.T.BoxGeometry(w, h, d), material), parent, x, y, z);
  }

  /** Cylinder along the given axis, centred on (x, y, z). */
  cyl(parent: Object3D, radius: number, length: number, material: ThreeModule.Material, x = 0, y = 0, z = 0, axis: "x" | "y" | "z" = "y", radiusBottom = radius, segments = 28) {
    const mesh = this.place(
      new this.T.Mesh(new this.T.CylinderGeometry(radius, radiusBottom, length, segments), material),
      parent, x, y, z,
    );
    if (axis === "x") mesh.rotation.z = Math.PI / 2;
    if (axis === "z") mesh.rotation.x = Math.PI / 2;
    return mesh;
  }

  /** A per-model copy of a material, for parts whose colour changes with machine state. */
  own(material: Material) {
    return material.clone();
  }
}

export const smooth = (t: number) => t * t * (3 - 2 * t);
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** Progress through a sub-phase [start, end] of a cycle, eased. */
export const phase = (progress: number, start: number, end: number) =>
  smooth(clamp01((progress - start) / (end - start)));

/** Two-link planar inverse kinematics for robot arms, elbow up. Angles from horizontal. */
export function solveArm(reach: number, height: number, upper: number, fore: number) {
  const distance = Math.min(Math.hypot(reach, height), upper + fore - 1e-4);
  const cosine = (distance * distance - upper * upper - fore * fore) / (2 * upper * fore);
  const elbow = -Math.acos(Math.max(-1, Math.min(1, cosine)));
  const shoulder = Math.atan2(height, reach) - Math.atan2(fore * Math.sin(elbow), upper + fore * Math.cos(elbow));
  return { shoulder, elbow };
}

export function stripeTexture(T: Three, a: string, b: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d")!;
  context.fillStyle = a;
  context.fillRect(0, 0, 64, 64);
  context.fillStyle = b;
  for (let offset = -64; offset < 128; offset += 32) {
    context.beginPath();
    context.moveTo(offset, 0);
    context.lineTo(offset + 16, 0);
    context.lineTo(offset + 16 + 64, 64);
    context.lineTo(offset + 64, 64);
    context.closePath();
    context.fill();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function softDotTexture(T: Three) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.45, "rgba(255,255,255,0.55)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
