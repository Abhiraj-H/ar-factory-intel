import type * as ThreeModule from "three";
import type { MachineKind } from "../plant.ts";
import { Kit, phase, smooth, solveArm } from "./kit.ts";
import type { Object3D, TwinModel } from "./kit.ts";

// Models are built to sit on a 1 x 1 marker: footprint within ±0.45, Y up, origin on the floor.

type Builder = (kit: Kit) => TwinModel;

function controlPanel(kit: Kit, parent: Object3D, x: number, z: number, height = 0.42, facing = 0) {
  const { p } = kit;
  const panel = kit.group(parent, x, 0, z);
  panel.rotation.y = facing;
  kit.cyl(panel, 0.012, height, p.dark, 0, height / 2, 0);
  const head = kit.group(panel, 0, height + 0.05, 0);
  head.rotation.x = -0.35;
  kit.box(head, 0.12, 0.1, 0.03, p.body);
  kit.box(head, 0.09, 0.055, 0.004, p.screen, 0, 0.01, 0.016);
  // Emergency stop: red mushroom on a yellow collar.
  kit.cyl(head, 0.012, 0.012, p.yellow, 0.04, -0.035, 0.018, "z");
  kit.cyl(head, 0.009, 0.016, new kit.T.MeshStandardMaterial({ color: 0xc62d1f, roughness: 0.4 }), 0.04, -0.035, 0.026, "z");
  return head;
}

/** Shared six-axis arm used by the assembly and welding robots. */
function robotArm(kit: Kit, parent: Object3D, paint: ThreeModule.Material) {
  const { p } = kit;
  const upper = 0.34;
  const fore = 0.3;
  kit.cyl(parent, 0.11, 0.08, p.dark, 0, 0.04, 0);
  const base = kit.group(parent, 0, 0.08, 0);
  kit.cyl(base, 0.09, 0.06, paint, 0, 0.03, 0);
  kit.box(base, 0.1, 0.08, 0.12, paint, 0, 0.09, 0);
  const shoulder = kit.group(base, 0, 0.1, 0);
  kit.cyl(shoulder, 0.05, 0.13, p.dark, 0, 0, 0, "z");
  kit.box(shoulder, upper, 0.065, 0.07, paint, upper / 2, 0, 0);
  const elbow = kit.group(shoulder, upper, 0, 0);
  kit.cyl(elbow, 0.04, 0.1, p.dark, 0, 0, 0, "z");
  kit.box(elbow, fore, 0.05, 0.055, paint, fore / 2, 0, 0);
  kit.cyl(elbow, 0.03, 0.06, p.dark, -0.04, 0, 0, "x");
  const wrist = kit.group(elbow, fore, 0, 0);
  kit.cyl(wrist, 0.028, 0.07, p.dark, 0, 0, 0, "z");
  const tool = kit.group(wrist, 0, 0, 0);
  // Shoulder height in model space: base 0.08 + shoulder offset 0.1.
  const shoulderHeight = 0.18;

  /** Put the tool tip (toolLength below the wrist) at a yaw, reach and height around the base. */
  const reachPolar = (yaw: number, reach: number, y: number, toolLength: number) => {
    base.rotation.y = yaw;
    const solution = solveArm(reach, y + toolLength - shoulderHeight, upper, fore);
    shoulder.rotation.z = solution.shoulder;
    elbow.rotation.z = solution.elbow;
    // Keep the tool pointing straight down.
    wrist.rotation.z = -(solution.shoulder + solution.elbow) - Math.PI / 2;
  };
  /** Same, for a point in the arm's parent space. */
  const reachTo = (x: number, y: number, z: number, toolLength: number) =>
    reachPolar(Math.atan2(-z, x), Math.hypot(x, z), y, toolLength);
  return { base, tool, reachTo, reachPolar, joint: elbow };
}

const mill: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const housing = kit.own(p.body);
  kit.box(root, 0.72, 0.12, 0.5, p.bodyShade, 0, 0.06, 0);
  kit.box(root, 0.26, 0.68, 0.2, p.body, 0, 0.46, -0.16);
  kit.box(root, 0.6, 0.025, 0.07, p.dark, 0, 0.13, 0.04);
  const table = kit.group(root, 0.12, 0.16, 0.04);
  kit.box(table, 0.5, 0.04, 0.24, p.dark);
  for (const z of [-0.07, 0, 0.07]) kit.box(table, 0.48, 0.004, 0.014, p.steel, 0, 0.021, z);
  kit.box(table, 0.16, 0.04, 0.1, p.dark, 0, 0.04, 0);
  const workpiece = kit.box(table, 0.12, 0.05, 0.07, p.partMetal, 0, 0.085, 0);
  const head = kit.group(root, 0, 0.64, 0);
  kit.box(head, 0.2, 0.2, 0.24, housing, 0, 0, -0.05);
  kit.cyl(head, 0.055, 0.14, p.dark, 0, 0.17, -0.08);
  kit.cyl(head, 0.034, 0.08, p.steel, 0, -0.14, 0.03);
  const tool = kit.group(head, 0, -0.2, 0.03);
  kit.cyl(tool, 0.011, 0.07, p.steel);
  kit.box(tool, 0.026, 0.05, 0.004, p.steel);
  const coolant = kit.group(root, 0.16, 0, 0.12);
  kit.cyl(coolant, 0.012, 0.42, p.hose, 0, 0.3, -0.1);
  const nozzle = kit.cyl(coolant, 0.008, 0.12, p.hose, -0.08, 0.5, -0.06, "x");
  nozzle.rotation.y = 0.5;
  const panel = controlPanel(kit, root, 0.36, 0.2, 0.36, -0.4);

  return {
    root,
    anchors: { panel, coolant, drive: head, work: workpiece },
    hot: [housing],
    smokeFrom: head,
    footprint: [0.82, 0.62],
    height: 0.9,
    update({ progress, running, dt, machine }) {
      const lower = phase(progress, 0, 0.12) - phase(progress, 0.85, 1);
      head.position.y = 0.64 - 0.14 * lower;
      const traverse = phase(progress, 0.12, 0.85);
      table.position.x = progress > 0.85 ? -0.12 + 0.24 * phase(progress, 0.85, 1) : 0.12 - 0.24 * traverse;
      table.position.z = 0.04 + Math.sin(traverse * Math.PI * 4) * 0.02;
      tool.rotation.y += dt * (running ? 46 * machine.speed : 0);
      workpiece.scale.y = 1 - 0.25 * traverse;
      workpiece.position.y = 0.085 - 0.00625 * traverse;
    },
  };
};

const millSparks = (model: TwinModel, kit: Kit) => {
  const head = model.anchors.drive;
  const at = new kit.T.Vector3();
  return () => {
    if (head.position.y > 0.53) return null;
    at.set(0, head.position.y - 0.235, 0.03);
    return { at, color: 0xd8dcdc, rate: 34 };
  };
};

const press: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const cylinder = kit.own(p.dark);
  kit.box(root, 0.62, 0.2, 0.44, p.bodyShade, 0, 0.1, 0);
  kit.box(root, 0.44, 0.04, 0.34, p.dark, 0, 0.22, 0);
  for (const x of [-0.28, 0.28]) kit.box(root, 0.1, 0.62, 0.34, p.body, x, 0.51, 0);
  kit.box(root, 0.7, 0.18, 0.42, p.body, 0, 0.91, 0);
  const drive = kit.group(root, 0, 1.0, 0);
  kit.cyl(drive, 0.085, 0.16, cylinder, 0, 0.08, 0);
  kit.cyl(drive, 0.06, 0.03, p.steel, 0, 0.175, 0);
  const ram = kit.group(root, 0, 0.66, 0);
  kit.box(ram, 0.44, 0.11, 0.32, p.yellow);
  kit.box(ram, 0.2, 0.04, 0.16, p.steel, 0, -0.075, 0);
  kit.cyl(ram, 0.03, 0.18, p.steel, 0, 0.14, 0);
  kit.box(root, 0.2, 0.04, 0.16, p.steel, 0, 0.26, 0);
  const blank = kit.box(root, 0.16, 0.014, 0.12, p.partMetal, 0, 0.287, 0);
  const curtain = new T.MeshBasicMaterial({ color: 0xd8351f });
  for (const x of [-0.21, 0.21]) {
    kit.cyl(root, 0.012, 0.34, p.yellow, x, 0.4, 0.2);
    kit.box(root, 0.006, 0.26, 0.004, curtain, x + (x < 0 ? 0.013 : -0.013), 0.4, 0.2);
  }
  const coolant = kit.group(root, 0.0, 0, -0.3);
  kit.box(coolant, 0.22, 0.16, 0.08, p.dark, 0, 0.3, 0);
  for (let i = 0; i < 6; i++) kit.box(coolant, 0.006, 0.13, 0.085, p.steel, -0.09 + i * 0.036, 0.3, 0);
  kit.cyl(coolant, 0.012, 0.62, p.hose, 0.06, 0.68, 0.06);
  const panel = controlPanel(kit, root, 0.4, 0.22, 0.34, -0.5);

  return {
    root,
    anchors: { panel, coolant, drive, work: blank },
    hot: [cylinder],
    smokeFrom: drive,
    footprint: [0.84, 0.66],
    height: 1.2,
    update({ progress }) {
      const strike = progress < 0.3 ? (progress / 0.3) ** 2 : progress < 0.42 ? 1 : 1 - smooth((progress - 0.42) / 0.58);
      ram.position.y = 0.66 - 0.275 * strike;
      const formed = progress > 0.3;
      blank.scale.set(formed ? 1.12 : 1, formed ? 0.55 : 1, formed ? 1.08 : 1);
    },
  };
};

const laser: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const headPaint = kit.own(p.dark);
  kit.box(root, 0.84, 0.2, 0.52, p.bodyShade, 0, 0.1, 0);
  for (const z of [-0.25, 0.25]) kit.box(root, 0.84, 0.04, 0.04, p.dark, 0, 0.24, z);
  kit.box(root, 0.74, 0.02, 0.44, p.dark, 0, 0.205, 0);
  kit.box(root, 0.62, 0.008, 0.38, p.partMetal, 0, 0.219, 0);
  const centres: [number, number][] = [[-0.16, -0.09], [0.16, -0.09], [-0.16, 0.09], [0.16, 0.09]];
  const holeMaterial = new T.MeshStandardMaterial({ color: 0x1a1c1c, roughness: 0.9 });
  const holes = centres.map(([x, z]) => {
    const hole = new T.Mesh(new T.CircleGeometry(0.06, 32), holeMaterial);
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(x, 0.2235, z);
    root.add(hole);
    return hole;
  });
  const gantry = kit.group(root, 0, 0, 0);
  kit.box(gantry, 0.07, 0.07, 0.6, p.body, 0, 0.34, 0);
  for (const z of [-0.26, 0.26]) kit.box(gantry, 0.06, 0.12, 0.05, p.body, 0, 0.28, z);
  const head = kit.group(gantry, 0.05, 0, 0);
  kit.box(head, 0.06, 0.12, 0.07, headPaint, 0, 0.33, 0);
  kit.cyl(head, 0.02, 0.04, p.steel, 0, 0.255, 0, "y", 0.006);
  const beamMaterial = new T.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.9 });
  const beam = kit.cyl(head, 0.0035, 0.03, beamMaterial, 0, 0.233, 0);
  beam.castShadow = false;
  const coolant = kit.group(root, 0.3, 0, -0.36);
  kit.box(coolant, 0.18, 0.24, 0.1, p.body, 0, 0.12, 0);
  for (let i = 0; i < 5; i++) kit.box(coolant, 0.14, 0.006, 0.004, p.dark, 0, 0.06 + i * 0.03, 0.052);
  kit.cyl(coolant, 0.012, 0.3, p.hose, -0.1, 0.28, 0.06, "x");
  kit.cyl(root, 0.035, 0.32, p.steel, -0.38, 0.16, -0.32);
  const panel = controlPanel(kit, root, -0.36, 0.3, 0.3, 0.5);
  const tip = new T.Vector3();

  let cutting = false;
  return {
    root,
    anchors: { panel, coolant, drive: gantry, work: head },
    hot: [headPaint],
    smokeFrom: head,
    footprint: [0.92, 0.66],
    height: 0.6,
    sparks: () => {
      if (!cutting) return null;
      tip.set(gantry.position.x + head.position.x, 0.225, head.position.z);
      return { at: tip, color: 0xffa64a, rate: 110 };
    },
    update({ progress, running, machine }) {
      const part = machine.completedCycles;
      const [cx, cz] = centres[part % 4];
      const [px, pz] = centres[(part + 3) % 4];
      const radius = 0.06;
      let x: number;
      let z: number;
      if (progress < 0.08) {
        const t = smooth(progress / 0.08);
        x = px + radius + (cx - px) * t;
        z = pz + (cz - pz) * t;
        cutting = false;
      } else if (progress < 0.92) {
        const angle = ((progress - 0.08) / 0.84) * Math.PI * 2;
        x = cx + radius * Math.cos(angle);
        z = cz + radius * Math.sin(angle);
        cutting = running;
      } else {
        x = cx + radius;
        z = cz;
        cutting = false;
      }
      gantry.position.x = x - 0.05;
      head.position.z = z;
      beam.visible = cutting;
      const done = part % 4;
      holes.forEach((hole, index) => (hole.visible = index < done));
    },
  };
};

const robot: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const paint = kit.own(p.orange);
  const conveyors = [-0.36, 0.36].map((z) => {
    const conveyor = kit.group(root, 0, 0, z);
    kit.box(conveyor, 0.82, 0.05, 0.14, p.dark, 0, 0.17, 0);
    kit.box(conveyor, 0.8, 0.012, 0.12, p.rubber, 0, 0.2, 0);
    for (const x of [-0.36, 0.36]) for (const side of [-0.05, 0.05]) kit.box(conveyor, 0.02, 0.15, 0.02, p.dark, x, 0.075, side);
    return conveyor;
  });
  const arm = robotArm(kit, root, paint);
  kit.box(arm.tool, 0.05, 0.05, 0.06, p.dark, 0.025, 0, 0);
  const fingers = [-1, 1].map((side) => kit.box(arm.tool, 0.04, 0.012, 0.012, p.steel, 0.07, 0, side * 0.03));
  const carried = kit.box(arm.tool, 0.07, 0.05, 0.07, p.partPlastic, 0.1, 0, 0);
  carried.rotation.z = Math.PI / 2;
  const incoming = kit.box(conveyors[0], 0.07, 0.05, 0.07, p.partPlastic, 0, 0.231, 0);
  const outgoing = kit.box(conveyors[1], 0.07, 0.05, 0.07, p.partPlastic, 0, 0.231, 0);
  const coolant = kit.group(root, -0.34, 0, 0.0);
  kit.box(coolant, 0.12, 0.3, 0.16, p.body, 0, 0.15, 0);
  for (let i = 0; i < 4; i++) kit.box(coolant, 0.005, 0.02, 0.12, p.dark, 0.061, 0.22 - i * 0.03, 0);
  const panel = controlPanel(kit, root, 0.34, 0.0, 0.34, -Math.PI / 2);

  // Gripper tip heights: above the belt to travel, at the part to pick and place. The arm
  // swings round the back (yaw through 180°) so it clears the control panel in front.
  const travel = 0.42;
  const grip = 0.206;
  const pick = Math.PI / 2;
  const place = (Math.PI * 3) / 2;
  const keys: [t: number, yaw: number, y: number][] = [
    [0, pick, travel], [0.22, pick, grip], [0.3, pick, grip], [0.4, pick, travel],
    [0.62, place, travel], [0.72, place, grip], [0.78, place, grip], [0.88, place, travel], [1, pick, travel],
  ];

  return {
    root,
    anchors: { panel, coolant, drive: arm.joint, work: arm.tool },
    hot: [paint],
    smokeFrom: arm.base,
    footprint: [0.86, 0.9],
    height: 0.75,
    update({ progress }) {
      let index = keys.findIndex(([t]) => t > progress) - 1;
      if (index < 0) index = keys.length - 2;
      const [t0, yaw0, y0] = keys[index];
      const [t1, yaw1, y1] = keys[index + 1];
      const t = smooth(Math.min(1, Math.max(0, (progress - t0) / (t1 - t0))));
      arm.reachPolar(yaw0 + (yaw1 - yaw0) * t, 0.36, y0 + (y1 - y0) * t, 0.125);
      const holding = progress >= 0.3 && progress < 0.78;
      carried.visible = holding;
      fingers.forEach((finger, side) => (finger.position.z = (side ? 1 : -1) * (holding ? 0.037 : 0.045)));
      incoming.visible = progress < 0.3;
      incoming.position.x = -0.34 * (1 - phase(progress, 0, 0.2));
      outgoing.visible = progress >= 0.78;
      outgoing.position.x = 0.34 * phase(progress, 0.82, 1);
    },
  };
};

const packer: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const sealer = kit.own(p.yellow);
  kit.box(root, 0.86, 0.06, 0.22, p.dark, 0, 0.2, 0);
  for (const x of [-0.38, 0.38]) for (const z of [-0.09, 0.09]) kit.box(root, 0.025, 0.17, 0.025, p.dark, x, 0.085, z);
  const beltTexture = (() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 16;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#1e2020";
    context.fillRect(0, 0, 128, 16);
    context.fillStyle = "#3a3d3d";
    for (let x = 0; x < 128; x += 16) context.fillRect(x, 0, 3, 16);
    const texture = new T.CanvasTexture(canvas);
    texture.wrapS = T.RepeatWrapping;
    texture.repeat.set(6, 1);
    return texture;
  })();
  kit.box(root, 0.84, 0.008, 0.18, new T.MeshStandardMaterial({ map: beltTexture, roughness: 0.9 }), 0, 0.234, 0);
  for (const z of [-0.105, 0.105]) kit.box(root, 0.86, 0.03, 0.008, p.steel, 0, 0.26, z);
  const boxes = Array.from({ length: 3 }, () => {
    const group = kit.group(root, 0, 0.238, 0);
    kit.box(group, 0.12, 0.09, 0.12, p.cardboard, 0, 0.045, 0);
    const flaps = [-1, 1].map((side) => {
      const hinge = kit.group(group, 0, 0.09, side * 0.06);
      kit.box(hinge, 0.12, 0.004, 0.06, p.cardboard, 0, 0, -side * 0.03);
      return { hinge, side };
    });
    const tape = kit.box(group, 0.12, 0.002, 0.03, new T.MeshStandardMaterial({ color: 0x9a6b3a, roughness: 0.4 }), 0, 0.092, 0);
    return { group, flaps, tape };
  });
  for (const z of [-0.14, 0.14]) kit.box(root, 0.03, 0.32, 0.03, p.body, 0.12, 0.4, z);
  kit.box(root, 0.07, 0.05, 0.32, p.body, 0.12, 0.56, 0);
  const head = kit.group(root, 0.12, 0.47, 0);
  kit.box(head, 0.08, 0.06, 0.06, sealer, 0, 0, 0);
  const roll = kit.cyl(head, 0.035, 0.03, new T.MeshStandardMaterial({ color: 0x9a6b3a, roughness: 0.5 }), 0, 0.06, 0, "z");
  kit.cyl(head, 0.03, 0.12, p.steel, 0, 0.05, 0);
  for (let i = 0; i < 4; i++) kit.box(root, 0.11, 0.008, 0.12, p.cardboard, -0.47, 0.21 + i * 0.01, 0);
  const coolant = head;
  const drive = kit.group(root, -0.3, 0, 0.14);
  kit.cyl(drive, 0.04, 0.08, p.hose, 0, 0.17, 0, "z");
  kit.box(drive, 0.06, 0.06, 0.04, p.dark, 0.07, 0.17, 0);
  const panel = controlPanel(kit, root, 0.32, 0.22, 0.32, -0.5);

  return {
    root,
    anchors: { panel, coolant, drive, work: head },
    hot: [sealer],
    smokeFrom: head,
    footprint: [0.96, 0.5],
    height: 0.7,
    update({ progress, dt, running, machine }) {
      boxes.forEach(({ group, flaps, tape }, index) => {
        // Each part moves every carton on by one pitch, so the belt is seamless across cycles.
        const x = -0.42 + (((progress + index) / 3) % 1) * 0.84;
        group.position.x = x;
        group.visible = x > -0.41 && x < 0.41;
        const fold = Math.min(1, Math.max(0, (x + 0.2) / 0.22));
        flaps.forEach(({ hinge, side }) => (hinge.rotation.x = side * (1 - fold) * 1.3));
        tape.visible = x > 0.12;
      });
      const nearest = Math.min(...boxes.map(({ group }) => Math.abs(group.position.x - 0.12)));
      head.position.y = 0.47 - 0.07 * Math.max(0, 1 - nearest / 0.05);
      beltTexture.offset.x -= dt * (running ? 0.9 * machine.speed : 0);
      roll.rotation.y += dt * (running ? 3 : 0);
    },
  };
};

const molder: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const barrel = kit.own(p.steel);
  const bands = kit.own(p.dark);
  kit.box(root, 0.88, 0.2, 0.3, p.bodyShade, 0, 0.1, 0);
  kit.box(root, 0.04, 0.26, 0.26, p.body, -0.04, 0.33, 0);
  kit.box(root, 0.04, 0.26, 0.26, p.body, -0.42, 0.33, 0);
  for (const y of [0.24, 0.42]) for (const z of [-0.1, 0.1]) kit.cyl(root, 0.011, 0.4, p.steel, -0.23, y, z, "x");
  kit.box(root, 0.04, 0.14, 0.14, p.dark, -0.08, 0.33, 0);
  const platen = kit.group(root, -0.26, 0.33, 0);
  kit.box(platen, 0.04, 0.24, 0.24, p.body);
  kit.box(platen, 0.04, 0.14, 0.14, p.dark, 0.04, 0, 0);
  const ram = kit.cyl(root, 0.025, 1, p.steel, -0.33, 0.33, 0, "x");
  kit.cyl(root, 0.04, 0.32, barrel, 0.17, 0.33, 0, "x");
  for (let i = 0; i < 4; i++) kit.cyl(root, 0.048, 0.035, bands, 0.06 + i * 0.075, 0.33, 0, "x");
  kit.cyl(root, 0.012, 0.04, p.steel, -0.01, 0.33, 0, "x", 0.03);
  const carriage = kit.group(root, 0.39, 0.33, 0);
  kit.box(carriage, 0.12, 0.15, 0.17, p.body);
  kit.box(carriage, 0.08, 0.05, 0.12, p.dark, 0.0, 0.1, 0);
  kit.cyl(root, 0.065, 0.13, p.body, 0.28, 0.5, 0, "y", 0.018);
  const coolant = kit.group(root, -0.06, 0.48, 0);
  kit.box(coolant, 0.08, 0.03, 0.1, p.dark);
  for (const z of [-0.035, 0.035]) kit.cyl(coolant, 0.008, 0.16, p.hose, 0, -0.09, z + 0.11, "y");
  kit.box(root, 0.36, 0.22, 0.004, p.glass, -0.23, 0.35, 0.15);
  const part = kit.box(root, 0.05, 0.08, 0.08, p.partPlastic, -0.15, 0.33, 0);
  kit.box(root, 0.12, 0.01, 0.16, p.steel, -0.15, 0.205, 0);
  const panel = controlPanel(kit, root, 0.3, 0.22, 0.34, -0.4);

  return {
    root,
    anchors: { panel, coolant, drive: platen, work: part },
    hot: [barrel, bands],
    smokeFrom: carriage,
    footprint: [0.96, 0.5],
    height: 0.6,
    update({ progress }) {
      const closed = phase(progress, 0, 0.15) - phase(progress, 0.75, 0.88);
      // Moving mould face meets the fixed mould at x = -0.10 when closed.
      platen.position.x = -0.26 + 0.1 * closed;
      const rearPlatenFace = -0.4;
      const ramLength = platen.position.x - 0.02 - rearPlatenFace;
      ram.scale.y = Math.max(0.01, ramLength);
      ram.position.x = rearPlatenFace + ramLength / 2;
      carriage.position.x = 0.39 - 0.025 * (phase(progress, 0.15, 0.25) - phase(progress, 0.35, 0.5));
      const ejecting = progress > 0.8;
      part.visible = ejecting;
      part.position.y = 0.33 - 0.11 * phase(progress, 0.84, 0.97);
      part.rotation.z = 0.7 * phase(progress, 0.84, 0.97);
    },
  };
};

const lathe: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const housing = kit.own(p.body);
  kit.box(root, 0.84, 0.06, 0.3, p.dark, 0, 0.03, 0);
  kit.box(root, 0.82, 0.14, 0.26, p.bodyShade, 0, 0.13, 0);
  kit.box(root, 0.7, 0.02, 0.2, p.dark, 0.02, 0.21, 0.02);
  kit.box(root, 0.2, 0.22, 0.26, housing, -0.31, 0.31, 0);
  const spindle = kit.group(root, -0.19, 0.33, 0);
  kit.cyl(spindle, 0.065, 0.05, p.steel, 0, 0, 0, "x");
  for (let i = 0; i < 3; i++) {
    const jaw = kit.group(spindle, 0.03, 0, 0);
    jaw.rotation.x = (i * Math.PI * 2) / 3;
    kit.box(jaw, 0.025, 0.03, 0.02, p.dark, 0, 0.045, 0);
  }
  const stock = kit.cyl(spindle, 0.03, 0.3, p.partMetal, 0.17, 0, 0, "x");
  kit.box(root, 0.1, 0.12, 0.14, p.body, 0.35, 0.27, 0);
  kit.cyl(root, 0.018, 0.05, p.steel, 0.29, 0.33, 0, "x");
  const carriage = kit.group(root, 0.25, 0, 0);
  kit.box(carriage, 0.12, 0.04, 0.26, p.dark, 0, 0.22, 0.02);
  kit.box(carriage, 0.1, 0.04, 0.12, p.body, 0, 0.26, 0.08);
  kit.cyl(carriage, 0.045, 0.05, p.dark, 0, 0.305, 0.1, "y", 0.045, 8);
  kit.box(carriage, 0.012, 0.012, 0.05, p.yellow, 0, 0.33, 0.055);
  const coolant = kit.group(root, 0.05, 0, -0.1);
  kit.cyl(coolant, 0.01, 0.3, p.hose, 0, 0.4, 0);
  kit.cyl(coolant, 0.008, 0.1, p.hose, 0, 0.55, 0.05, "z");
  kit.box(root, 0.5, 0.26, 0.004, p.glass, 0.04, 0.36, 0.16);
  const panel = controlPanel(kit, root, 0.38, 0.22, 0.34, -0.5);
  const tip = new T.Vector3();
  let feeding = false;

  return {
    root,
    anchors: { panel, coolant, drive: spindle, work: carriage },
    hot: [housing],
    smokeFrom: spindle,
    footprint: [0.9, 0.5],
    height: 0.6,
    sparks: () => {
      if (!feeding) return null;
      tip.set(carriage.position.x, 0.33, 0.035);
      return { at: tip, color: 0xd4d8d8, rate: 40 };
    },
    update({ progress, running, dt, machine }) {
      spindle.rotation.x += dt * (running ? 32 * machine.speed : 0);
      feeding = running && progress > 0.1 && progress < 0.85;
      const feed = phase(progress, 0.1, 0.85);
      carriage.position.x = progress < 0.1 ? 0.25 - 0.03 * phase(progress, 0, 0.1) : progress < 0.85 ? 0.22 - 0.3 * feed : -0.08 + 0.33 * phase(progress, 0.85, 1);
      stock.scale.x = stock.scale.z = 1 - 0.18 * feed;
    },
  };
};

const welder: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const paint = kit.own(p.orange);
  kit.box(root, 0.18, 0.16, 0.2, p.body, 0.2, 0.08, 0);
  const table = kit.group(root, 0.2, 0.175, 0);
  kit.cyl(table, 0.13, 0.03, p.dark);
  const frame = kit.group(table, 0, 0.05, 0);
  for (const [x, z, w, d] of [[0, -0.08, 0.18, 0.02], [0, 0.08, 0.18, 0.02], [-0.08, 0, 0.02, 0.18], [0.08, 0, 0.02, 0.18]] as const) {
    kit.box(frame, w, 0.03, d, p.partMetal, x, 0.015, z);
  }
  const seamMaterial = new T.MeshStandardMaterial({ color: 0x6d5a45, roughness: 0.5, metalness: 0.6 });
  const seam = kit.box(root, 0.18, 0.006, 0.01, seamMaterial, 0.2, 0.258, 0.088);
  const arm = robotArm(kit, kit.group(root, -0.18, 0, 0), paint);
  kit.cyl(arm.tool, 0.014, 0.1, p.dark, 0.05, 0, 0, "x");
  kit.cyl(arm.tool, 0.006, 0.03, p.steel, 0.115, 0, 0, "x", 0.012);
  const arcMaterial = new T.MeshBasicMaterial({ color: 0xdff2ff });
  const arc = new T.Mesh(new T.SphereGeometry(0.012, 12, 8), arcMaterial);
  arc.position.set(0.135, 0, 0);
  arm.tool.add(arc);
  const flash = new T.PointLight(0x9fd4ff, 0, 0.8, 2);
  flash.position.set(0.14, 0, 0);
  arm.tool.add(flash);
  const coolant = kit.group(root, -0.36, 0, 0.18);
  kit.box(coolant, 0.1, 0.16, 0.12, p.body, 0, 0.08, 0);
  kit.cyl(coolant, 0.04, 0.03, p.steel, 0, 0.2, 0, "z");
  for (const x of [-0.4, 0, 0.4]) kit.box(root, 0.02, 0.36, 0.02, p.yellow, x, 0.18, -0.38);
  kit.box(root, 0.8, 0.3, 0.004, new T.MeshStandardMaterial({ color: 0x2a2d2d, transparent: true, opacity: 0.55, roughness: 0.8 }), 0, 0.2, -0.38);
  const panel = controlPanel(kit, root, 0.38, 0.28, 0.32, -0.5);
  const tip = new T.Vector3();
  let welding = false;

  return {
    root,
    anchors: { panel, coolant, drive: arm.joint, work: arm.tool },
    hot: [paint],
    smokeFrom: table,
    footprint: [0.9, 0.86],
    height: 0.75,
    sparks: () => {
      if (!welding) return null;
      tip.set(0.11 + seam.scale.x * 0.18, 0.26, 0.09);
      return { at: tip, color: 0xffcf7a, rate: 70 };
    },
    update({ progress, running, time, machine }) {
      const approach = phase(progress, 0, 0.15);
      const weld = phase(progress, 0.15, 0.8);
      const retract = phase(progress, 0.8, 1);
      // Seam runs along the front rail of the fixture, in the arm's space (arm sits at x = -0.18).
      const seamStart = [0.29, 0.262, 0.09];
      const seamEnd = [0.47, 0.262, 0.09];
      const home = [0.28, 0.42, -0.05];
      let target: number[];
      if (progress < 0.15) target = home.map((value, i) => value + (seamStart[i] - value) * approach);
      else if (progress < 0.8) target = seamStart.map((value, i) => value + (seamEnd[i] - value) * weld);
      else target = seamEnd.map((value, i) => value + (home[i] - value) * retract);
      arm.reachTo(target[0], target[1], target[2], 0.135);
      welding = running && progress > 0.15 && progress < 0.8;
      arc.visible = welding;
      flash.intensity = welding ? 0.35 + 0.25 * Math.sin(time * 70) : 0;
      seam.scale.x = Math.max(0.001, progress < 0.15 ? 0.001 : progress < 0.8 ? weld : 1);
      seam.position.x = 0.11 + (0.18 * seam.scale.x) / 2;
      table.rotation.y = (machine.completedCycles + phase(progress, 0.85, 1)) * (Math.PI / 2);
    },
  };
};

/** Hydraulic CNC press brake: two C-frame uprights, a ram with the punch, a V-die and a back gauge. */
const brake: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const cylinderPaint = kit.own(p.dark);
  for (const x of [-0.36, 0.36]) {
    // C-frame upright, open towards the operator.
    kit.box(root, 0.08, 0.78, 0.36, p.body, x, 0.39, -0.02);
    kit.box(root, 0.08, 0.12, 0.12, p.body, x, 0.62, 0.2);
    kit.box(root, 0.08, 0.22, 0.12, p.body, x, 0.11, 0.2);
    kit.cyl(root, 0.045, 0.16, cylinderPaint, x, 0.86, 0.12);
    kit.cyl(root, 0.03, 0.03, p.steel, x, 0.955, 0.12);
  }
  // Lower beam with the V-die along its top edge.
  kit.box(root, 0.64, 0.24, 0.08, p.bodyShade, 0, 0.12, 0.17);
  kit.box(root, 0.6, 0.03, 0.05, p.dark, 0, 0.255, 0.17);
  kit.box(root, 0.58, 0.012, 0.012, p.rubber, 0, 0.272, 0.17);
  // Ram with the punch, driven down by the two cylinders.
  const ram = kit.group(root, 0, 0.62, 0.17);
  kit.box(ram, 0.64, 0.2, 0.07, p.yellow);
  kit.box(ram, 0.6, 0.04, 0.035, p.dark, 0, -0.12, 0);
  const tip = kit.box(ram, 0.58, 0.02, 0.012, p.steel, 0, -0.15, 0);
  tip.rotation.x = Math.PI / 4;
  for (const x of [-0.36, 0.36]) kit.cyl(ram, 0.016, 0.26, p.steel, x, 0.2, -0.05);
  // Back gauge: two fingers on a crossbar behind the die.
  const gauge = kit.group(root, 0, 0.27, 0.05);
  kit.box(gauge, 0.6, 0.025, 0.025, p.dark);
  for (const x of [-0.16, 0.16]) kit.box(gauge, 0.03, 0.035, 0.05, p.steel, x, 0.012, 0.03);
  // Front sheet supports.
  for (const x of [-0.18, 0.18]) kit.box(root, 0.025, 0.012, 0.16, p.dark, x, 0.255, 0.3);
  // The blank: two halves hinged on the bend line, so the flanges rise as the punch goes in.
  const blank = kit.group(root, 0, 0.278, 0.17);
  const flanges = [1, -1].map((side) => {
    const hinge = kit.group(blank, 0, 0, 0);
    kit.box(hinge, 0.4, 0.008, 0.11, p.partMetal, 0, 0, side * 0.055);
    return { hinge, side };
  });
  // Hydraulic power pack and oil cooler beside the right upright.
  const coolant = kit.group(root, 0.44, 0, -0.26);
  kit.box(coolant, 0.08, 0.3, 0.14, p.body, 0, 0.15, 0);
  for (let i = 0; i < 5; i++) kit.box(coolant, 0.085, 0.006, 0.12, p.dark, 0, 0.08 + i * 0.04, 0);
  kit.cyl(coolant, 0.01, 0.6, p.hose, -0.06, 0.58, 0.1);
  const panel = controlPanel(kit, root, -0.3, 0.38, 0.36, 0.3);

  return {
    root,
    anchors: { panel, coolant, drive: ram, work: blank },
    hot: [cylinderPaint],
    smokeFrom: ram,
    footprint: [0.92, 0.66],
    height: 1.0,
    update({ progress }) {
      // Approach fast, bend slowly, hold, then return; the backgauge retracts after each bend.
      const approach = phase(progress, 0.12, 0.3);
      const bend = phase(progress, 0.3, 0.5);
      const ret = phase(progress, 0.58, 0.8);
      ram.position.y = 0.62 - 0.17 * approach - 0.03 * bend + 0.2 * ret;
      if (ret > 0) ram.position.y = 0.42 + 0.2 * ret;
      const angle = (Math.PI / 4) * bend * (1 - 0.08 * ret);
      const removed = phase(progress, 0.82, 0.98);
      flanges.forEach(({ hinge, side }) => (hinge.rotation.x = -side * angle));
      blank.position.y = 0.278 - 0.02 * bend;
      blank.position.z = 0.17 + 0.25 * removed + 0.25 * (1 - phase(progress, 0, 0.12)) * (progress < 0.12 ? 1 : 0);
      blank.visible = removed < 0.95;
      if (progress < 0.3) flanges.forEach(({ hinge }) => (hinge.rotation.x = 0));
      gauge.position.z = 0.05 - 0.05 * phase(progress, 0.5, 0.6) + 0.05 * phase(progress, 0.85, 1);
    },
  };
};

/** Oil-injected screw air compressor package with its air receiver tank. */
const compressor: Builder = (kit) => {
  const { p, T } = kit;
  const root = new T.Group();
  const enclosure = kit.own(p.body);
  // Acoustic enclosure with louvres.
  kit.box(root, 0.44, 0.04, 0.4, p.dark, -0.14, 0.02, 0);
  kit.box(root, 0.42, 0.46, 0.38, enclosure, -0.14, 0.27, 0);
  for (let i = 0; i < 6; i++) kit.box(root, 0.3, 0.012, 0.004, p.dark, -0.14, 0.12 + i * 0.045, 0.192);
  // Cooler fan in the roof.
  kit.cyl(root, 0.13, 0.02, p.dark, -0.14, 0.505, 0);
  const fan = kit.group(root, -0.14, 0.52, 0);
  for (let i = 0; i < 5; i++) {
    const blade = kit.box(fan, 0.11, 0.004, 0.035, p.steel, 0.055, 0, 0);
    const holder = kit.group(fan, 0, 0, 0);
    holder.rotation.y = (i * Math.PI * 2) / 5;
    holder.add(blade);
  }
  kit.cyl(fan, 0.025, 0.02, p.steel);
  // Motor on the side, the drive anchor.
  const drive = kit.group(root, -0.4, 0, 0.06);
  kit.cyl(drive, 0.07, 0.16, p.hose, 0, 0.16, 0, "x");
  for (let i = 0; i < 6; i++) kit.box(drive, 0.15, 0.004, 0.012, p.dark, 0, 0.16 + 0.07 * Math.cos(i), 0.07 * Math.sin(i));
  // Vertical air receiver with domed ends, linked by the discharge pipe.
  const tank = kit.group(root, 0.27, 0, -0.02);
  for (const [x, z] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]] as const) kit.cyl(tank, 0.01, 0.08, p.dark, x, 0.04, z);
  kit.cyl(tank, 0.11, 0.5, p.body, 0, 0.36, 0);
  const dome = new T.SphereGeometry(0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const top = new T.Mesh(dome, p.body);
  top.position.y = 0.61;
  top.castShadow = true;
  tank.add(top);
  const bottom = new T.Mesh(dome, p.body);
  bottom.rotation.x = Math.PI;
  bottom.position.y = 0.11;
  tank.add(bottom);
  kit.cyl(tank, 0.012, 0.06, p.yellow, 0, 0.73, 0);
  kit.cyl(root, 0.014, 0.28, p.steel, 0.07, 0.42, 0.0, "x");
  // Pressure gauge on the receiver: the needle reads the work anchor.
  const dial = kit.group(tank, 0, 0.5, 0.115);
  kit.cyl(dial, 0.035, 0.012, p.steel, 0, 0, 0, "z");
  const face = kit.cyl(dial, 0.03, 0.002, new T.MeshBasicMaterial({ color: 0xf1f2ee }), 0, 0, 0.007, "z");
  face.castShadow = false;
  const needle = kit.group(dial, 0, 0, 0.01);
  kit.box(needle, 0.004, 0.025, 0.002, new T.MeshBasicMaterial({ color: 0xc62d1f }), 0, 0.011, 0);
  // Oil cooler core behind the fan, the coolant anchor.
  const coolant = kit.group(root, -0.14, 0.38, -0.2);
  kit.box(coolant, 0.3, 0.16, 0.02, p.dark);
  for (let i = 0; i < 8; i++) kit.box(coolant, 0.004, 0.15, 0.025, p.steel, -0.13 + i * 0.037, 0, 0);
  const panel = controlPanel(kit, root, 0.06, 0.26, 0.3, 0);

  return {
    root,
    anchors: { panel, coolant, drive, work: tank },
    hot: [enclosure],
    smokeFrom: fan,
    footprint: [0.9, 0.56],
    height: 0.75,
    update({ running, dt, time, machine }) {
      fan.rotation.y += dt * (running ? 18 * machine.speed : 0);
      // Loaded/unloaded control: pressure swings in a narrow band while the compressor runs.
      needle.rotation.z = running ? -0.6 + 0.25 * Math.sin(time * 0.6) : 0.9;
    },
  };
};

const builders: Record<MachineKind, Builder> = { mill, press, laser, robot, packer, molder, lathe, welder, brake, compressor };

export function buildMachine(kit: Kit, kind: MachineKind): TwinModel {
  const model = builders[kind](kit);
  if (kind === "mill") model.sparks = millSparks(model, kit);
  return model;
}
