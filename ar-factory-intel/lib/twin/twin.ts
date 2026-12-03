import type * as ThreeModule from "three";
import type { MachineKind } from "../plant.ts";
import { channelsFor } from "../recordings.ts";
import type { MachineRuntime } from "../sim/engine.ts";
import type { TwinAnchor } from "../sim/procedures.ts";
import { Kit, softDotTexture, stripeTexture } from "./kit.ts";
import type { Three, TwinModel } from "./kit.ts";
import { buildMachine } from "./machines.ts";

export type TwinOptions = {
  /** Plant overview minis skip the per-machine light and shadow catcher. */
  mini?: boolean;
};

export type TwinInstance = {
  object: ThreeModule.Group;
  model: TwinModel;
  tick(input: {
    machine: MachineRuntime;
    progress: number;
    time: number;
    dt: number;
    highlight: TwinAnchor | null;
    lockedOut: boolean;
  }): void;
  dispose(): void;
};

const SPARK_COUNT = 90;
const SMOKE_COUNT = 14;

export function createTwin(T: Three, kind: MachineKind, options: TwinOptions = {}): TwinInstance {
  const kit = new Kit(T);
  const object = new T.Group();
  const model = buildMachine(kit, kind);
  const body = new T.Group();
  body.add(model.root);
  object.add(body);

  const [width, depth] = model.footprint;

  // Hazard floor tape around the machine's footprint.
  const tapeWidth = 0.025;
  for (const [w, d, x, z] of [
    [width + tapeWidth * 2, tapeWidth, 0, depth / 2 + tapeWidth / 2],
    [width + tapeWidth * 2, tapeWidth, 0, -depth / 2 - tapeWidth / 2],
    [tapeWidth, depth, width / 2 + tapeWidth / 2, 0],
    [tapeWidth, depth, -width / 2 - tapeWidth / 2, 0],
  ] as const) {
    const stripes = stripeTexture(T, "#e0a40f", "#1d1f1f");
    stripes.repeat.set(Math.max(w, d) / 0.06, 1);
    if (d > w) stripes.rotation = Math.PI / 2;
    const strip = new T.Mesh(new T.BoxGeometry(w, 0.002, d), new T.MeshStandardMaterial({ map: stripes, roughness: 0.8 }));
    strip.position.set(x, 0.001, z);
    strip.receiveShadow = true;
    object.add(strip);
  }

  if (!options.mini) {
    const shadow = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), new T.ShadowMaterial({ opacity: 0.3 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.receiveShadow = true;
    object.add(shadow);
    const sun = new T.DirectionalLight(0xffffff, 1.35);
    sun.position.set(0.7, 1.6, 1.0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -0.9;
    sun.shadow.camera.right = 0.9;
    sun.shadow.camera.top = 0.9;
    sun.shadow.camera.bottom = -0.9;
    sun.shadow.camera.near = 0.1;
    sun.shadow.camera.far = 4;
    sun.shadow.bias = -0.0008;
    sun.target = object;
    object.add(sun);
  }

  // Andon stack light at the back corner: red over amber over green, like on the floor.
  const lamp = (color: number) =>
    new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.92 });
  const lamps = { red: lamp(0xe0301e), amber: lamp(0xf2a50c), green: lamp(0x2fb84a) };
  const stack = kit.group(object, width / 2 - 0.05, 0, -depth / 2 + 0.05);
  kit.cyl(stack, 0.008, model.height * 0.75, kit.p.dark, 0, (model.height * 0.75) / 2, 0);
  const stackTop = model.height * 0.75;
  (["green", "amber", "red"] as const).forEach((name, index) => {
    kit.cyl(stack, 0.026, 0.045, lamps[name], 0, stackTop + 0.03 + index * 0.048, 0);
  });
  kit.cyl(stack, 0.027, 0.012, kit.p.dark, 0, stackTop + 0.03 + 3 * 0.048 - 0.018, 0);

  // Sparks and chips: additive points whose colour fades to black as they die.
  const sparkPositions = new Float32Array(SPARK_COUNT * 3).fill(-50);
  const sparkColors = new Float32Array(SPARK_COUNT * 3);
  const sparkVelocity = new Float32Array(SPARK_COUNT * 3);
  const sparkLife = new Float32Array(SPARK_COUNT);
  const sparkGeometry = new T.BufferGeometry();
  sparkGeometry.setAttribute("position", new T.BufferAttribute(sparkPositions, 3));
  sparkGeometry.setAttribute("color", new T.BufferAttribute(sparkColors, 3));
  const sparks = new T.Points(
    sparkGeometry,
    new T.PointsMaterial({ size: options.mini ? 0.008 : 0.014, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
  );
  sparks.frustumCulled = false;
  body.add(sparks);
  let sparkCursor = 0;
  let sparkDebt = 0;
  const sparkColor = new T.Color();

  // Smoke: a handful of soft sprites, each with its own opacity.
  const smokeTexture = softDotTexture(T);
  const smoke = Array.from({ length: SMOKE_COUNT }, () => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: smokeTexture, color: 0x6f7472, transparent: true, opacity: 0, depthWrite: false }));
    sprite.visible = false;
    object.add(sprite);
    return { sprite, life: 0, drift: 0 };
  });
  let smokeDebt = 0;
  const smokeOrigin = new T.Vector3();

  // Repair guide: a pulsing bracket round the part and an arrow above it.
  const guideMaterial = new T.MeshBasicMaterial({ color: 0xffc21a, transparent: true, opacity: 0.95, depthTest: false });
  const bracket = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)),
    new T.LineBasicMaterial({ color: 0xffc21a, depthTest: false, transparent: true }),
  );
  bracket.renderOrder = 10;
  const fill = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({ color: 0xffc21a, transparent: true, opacity: 0.22, depthTest: false, depthWrite: false }),
  );
  fill.renderOrder = 9;
  // A safety-yellow arrow with a dark outline, sized to read from across a desk.
  const arrow = new T.Group();
  const outline = new T.MeshBasicMaterial({ color: 0x1b1d1c, side: T.BackSide, depthTest: false });
  const parts: [ThreeModule.BufferGeometry, number][] = [
    [new T.ConeGeometry(0.07, 0.13, 24), 0],
    [new T.CylinderGeometry(0.022, 0.022, 0.16, 16), 0.14],
  ];
  parts.forEach(([geometry, y], index) => {
    const solid = new T.Mesh(geometry, guideMaterial);
    const edge = new T.Mesh(geometry, outline);
    edge.scale.setScalar(1.18);
    for (const mesh of [edge, solid]) {
      mesh.position.y = y;
      if (index === 0) mesh.rotation.x = Math.PI;
      arrow.add(mesh);
    }
    solid.renderOrder = 12;
    edge.renderOrder = 11;
  });
  bracket.visible = arrow.visible = fill.visible = false;
  object.add(bracket, fill, arrow);
  const anchorBoxes = new Map<TwinAnchor, ThreeModule.Box3>();
  const boxSize = new T.Vector3();
  const boxCentre = new T.Vector3();

  // Lockout tag hung on the control panel while the machine is isolated.
  const tag = new T.Group();
  const tagMaterial = new T.MeshStandardMaterial({ color: 0xc62d1f, roughness: 0.6 });
  const tagBody = new T.Mesh(new T.BoxGeometry(0.035, 0.055, 0.004), tagMaterial);
  tagBody.position.y = -0.04;
  const tagBand = new T.Mesh(new T.BoxGeometry(0.036, 0.012, 0.005), new T.MeshStandardMaterial({ color: 0xffffff }));
  tagBand.position.y = -0.03;
  const lock = new T.Mesh(new T.TorusGeometry(0.009, 0.003, 6, 12), kit.p.steel);
  lock.position.y = -0.008;
  tag.add(tagBody, tagBand, lock);
  tag.position.set(-0.03, -0.05, 0.02);
  tag.visible = false;
  model.anchors.panel.add(tag);

  const anchorBox = (anchor: TwinAnchor) => {
    let box = anchorBoxes.get(anchor);
    if (!box) {
      object.updateMatrixWorld(true);
      const inverse = object.matrixWorld.clone().invert();
      box = new T.Box3().setFromObject(model.anchors[anchor]).applyMatrix4(inverse);
      anchorBoxes.set(anchor, box);
    }
    return box;
  };

  let highlighted: TwinAnchor | null = null;

  return {
    object,
    model,
    tick({ machine, progress, time, dt, highlight, lockedOut }) {
      const running = machine.state === "running";
      model.update({ time, dt, progress, running, machine });

      // Stack light: one lamp, ISA style. Flashing means it needs someone now.
      const flash = (hz: number) => Math.floor(time * hz * 2) % 2 === 0;
      const on = { red: false, amber: false, green: false };
      if (machine.state === "fault") on.red = flash(2);
      else if (machine.state === "maintenance") on.amber = flash(0.8);
      else if (machine.condition || machine.status === "critical") on.red = true;
      else if (machine.status === "attention" || !running) on.amber = true;
      else on.green = true;
      for (const name of ["red", "amber", "green"] as const) {
        lamps[name].emissiveIntensity = on[name] ? 2.2 : 0.02;
        lamps[name].opacity = on[name] ? 1 : 0.55;
      }

      // Heat glow on the hottest parts as temperature climbs from its alarm level towards a trip.
      const channels = channelsFor(machine.spec.machineId);
      const hot = channels.temperature;
      const glowFrom = hot.alarm - (hot.alarm - hot.low) * 0.5;
      const heat = Math.min(1, Math.max(0, (machine.temperature - glowFrom) / ((hot.trip ?? hot.high) - glowFrom)));
      for (const material of model.hot) {
        material.emissive.setRGB(1, 0.24, 0.05);
        material.emissiveIntensity = heat * heat * 1.6;
      }

      // Vibration above normal shakes the whole machine while it runs.
      const shakeChannel = channels.vibration;
      const shakeFrom = shakeChannel.unit === "mm/s" ? shakeChannel.alarm * 0.53 : Infinity;
      const shake = running ? Math.max(0, machine.vibration - shakeFrom) * 0.0032 * (4.5 / shakeChannel.alarm) : 0;
      body.position.set((Math.random() - 0.5) * shake, 0, (Math.random() - 0.5) * shake);

      // Sparks.
      const source = running ? model.sparks?.() ?? null : null;
      if (source) {
        sparkDebt += source.rate * dt * machine.speed;
        sparkColor.setHex(source.color);
        while (sparkDebt >= 1) {
          sparkDebt -= 1;
          const i = sparkCursor;
          sparkCursor = (sparkCursor + 1) % SPARK_COUNT;
          sparkPositions.set([source.at.x, source.at.y, source.at.z], i * 3);
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.25 + Math.random() * 0.55;
          sparkVelocity.set([Math.cos(angle) * speed, 0.3 + Math.random() * 0.6, Math.sin(angle) * speed], i * 3);
          sparkLife[i] = 0.35 + Math.random() * 0.35;
        }
      }
      for (let i = 0; i < SPARK_COUNT; i++) {
        if (sparkLife[i] <= 0) continue;
        sparkLife[i] -= dt;
        const k = i * 3;
        sparkVelocity[k + 1] -= 2.6 * dt;
        sparkPositions[k] += sparkVelocity[k] * dt;
        sparkPositions[k + 1] = Math.max(0.005, sparkPositions[k + 1] + sparkVelocity[k + 1] * dt);
        sparkPositions[k + 2] += sparkVelocity[k + 2] * dt;
        const fade = Math.max(0, sparkLife[i] / 0.7);
        sparkColors[k] = sparkColor.r * fade;
        sparkColors[k + 1] = sparkColor.g * fade;
        sparkColors[k + 2] = sparkColor.b * fade;
        if (sparkLife[i] <= 0) sparkPositions[k + 1] = -50;
      }
      sparkGeometry.attributes.position.needsUpdate = true;
      sparkGeometry.attributes.color.needsUpdate = true;

      // Smoke once the machine is over its temperature limit.
      const smoking = machine.temperature >= hot.alarm;
      if (smoking) {
        smokeDebt += dt * (2 + heat * 6);
        while (smokeDebt >= 1) {
          smokeDebt -= 1;
          const puff = smoke.find((entry) => entry.life <= 0);
          if (!puff) break;
          model.smokeFrom.getWorldPosition(smokeOrigin);
          object.worldToLocal(smokeOrigin);
          puff.sprite.position.copy(smokeOrigin);
          puff.sprite.position.x += (Math.random() - 0.5) * 0.06;
          puff.life = 2.6;
          puff.drift = (Math.random() - 0.5) * 0.04;
          puff.sprite.visible = true;
        }
      }
      for (const puff of smoke) {
        if (puff.life <= 0) continue;
        puff.life -= dt;
        const age = 1 - puff.life / 2.6;
        puff.sprite.position.y += dt * 0.13;
        puff.sprite.position.x += dt * puff.drift;
        const size = (options.mini ? 0.05 : 0.08) + age * (options.mini ? 0.12 : 0.26);
        puff.sprite.scale.set(size, size, size);
        (puff.sprite.material as ThreeModule.SpriteMaterial).opacity = Math.sin(Math.PI * Math.min(1, age)) * 0.42;
        if (puff.life <= 0) puff.sprite.visible = false;
      }

      // Repair guide bracket and arrow.
      if (highlight !== highlighted) {
        highlighted = highlight;
        bracket.visible = arrow.visible = fill.visible = highlight !== null;
      }
      if (highlight) {
        const box = anchorBox(highlight);
        box.getSize(boxSize).addScalar(0.03);
        box.getCenter(boxCentre);
        const pulse = 1 + Math.sin(time * 6) * 0.04;
        bracket.position.copy(boxCentre);
        bracket.scale.copy(boxSize).multiplyScalar(pulse);
        fill.position.copy(boxCentre);
        fill.scale.copy(boxSize).multiplyScalar(pulse);
        (fill.material as ThreeModule.MeshBasicMaterial).opacity = 0.16 + 0.12 * Math.abs(Math.sin(time * 4));
        arrow.position.set(boxCentre.x, box.max.y + 0.1 + Math.abs(Math.sin(time * 3)) * 0.06, boxCentre.z);
      }
      tag.visible = lockedOut;
    },
    dispose() {
      object.traverse((child) => {
        const mesh = child as ThreeModule.Mesh;
        mesh.geometry?.dispose();
      });
    },
  };
}
