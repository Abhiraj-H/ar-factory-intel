"use client";

import type * as ThreeModule from "three";
import { specFor } from "../plant.ts";
import { repairSteps } from "../sim/procedures.ts";
import { readFrame, readGuide, readPlant } from "../sim/store.ts";
import type { Three } from "./kit.ts";
import { LABEL_HEIGHT, LABEL_WIDTH, drawMachineLabel, plateFont } from "./label.ts";
import { createPlantModel } from "./plant.ts";
import type { PlantInstance } from "./plant.ts";
import { createTwin } from "./twin.ts";
import type { TwinInstance } from "./twin.ts";

type Entity = HTMLElement & {
  object3D: ThreeModule.Object3D;
  sceneEl: HTMLElement & { camera?: ThreeModule.Camera; canvas?: HTMLCanvasElement; hasLoaded?: boolean };
  setObject3D(name: string, object: ThreeModule.Object3D): void;
  removeObject3D(name: string): void;
  emit(name: string, detail?: unknown): void;
};

// A-Frame components are plain objects with `this` bound to the component instance.
type Component<Data, State> = {
  schema: Record<string, { type: string; default?: unknown }>;
  init?(this: Instance<Data, State>): void;
  tick?(this: Instance<Data, State>, time: number, delta: number): void;
  remove?(this: Instance<Data, State>): void;
};
type Instance<Data, State> = { el: Entity; data: Data; state: State };

export type AFrameGlobal = {
  THREE: unknown;
  components: Record<string, unknown>;
  registerComponent(name: string, definition: object): void;
};

const shown = (object: ThreeModule.Object3D | null) => {
  for (let node = object; node; node = node.parent) if (!node.visible) return false;
  return true;
};

/** Plant-time progress through the current part, interpolated between whole-second steps. */
function liveProgress(machine: { state: string; progress: number; speed: number; spec: { cycleTime: number } }, fraction: number) {
  let progress = machine.progress;
  if (machine.state === "running") {
    progress += (fraction * machine.speed) / machine.spec.cycleTime;
    if (progress > 1) progress -= 1;
  }
  return progress;
}

export function registerTwinComponents(aframe: AFrameGlobal) {
  if (aframe.components["forgesight-twin"]) return;
  const T = aframe.THREE as Three;

  const twin: Component<
    { machine: string; label: boolean },
    { twin: TwinInstance; label?: { sprite: ThreeModule.Sprite; canvas: HTMLCanvasElement; texture: ThreeModule.CanvasTexture; clock: number }; font: string }
  > = {
    schema: { machine: { type: "string" }, label: { type: "boolean", default: true } },
    init() {
      const spec = specFor(this.data.machine);
      if (!spec) return;
      const instance = createTwin(T, spec.kind);
      this.state = { twin: instance, font: plateFont() };
      this.el.setObject3D("twin", instance.object);
      if (this.data.label) {
        const canvas = document.createElement("canvas");
        canvas.width = LABEL_WIDTH;
        canvas.height = LABEL_HEIGHT;
        const texture = new T.CanvasTexture(canvas);
        texture.colorSpace = T.SRGBColorSpace;
        texture.anisotropy = 4;
        const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture }));
        const width = 0.62;
        sprite.scale.set(width, (width * LABEL_HEIGHT) / LABEL_WIDTH, 1);
        // High enough to clear the stack light, which carries the twin's own alarm signal.
        sprite.position.set(0, instance.model.height + 0.6, 0);
        instance.object.add(sprite);
        this.state.label = { sprite, canvas, texture, clock: 1 };
      }
    },
    tick(time, delta) {
      if (!this.state?.twin || !shown(this.el.object3D)) return;
      const frame = readFrame(this.data.machine);
      if (!frame) return;
      const { machine, fraction } = frame;
      const guide = readGuide();
      const highlight =
        guide && guide.machineId === machine.spec.machineId
          ? repairSteps(machine.spec.kind, guide.reason)[guide.step]?.anchor ?? null
          : null;
      const dt = Math.min(0.1, delta / 1000);
      this.state.twin.tick({
        machine,
        progress: liveProgress(machine, fraction),
        time: time / 1000,
        dt,
        highlight,
        lockedOut: machine.state === "maintenance",
      });
      const label = this.state.label;
      // Step the plate aside during a repair so it never hides the part the arrow points at.
      if (label) label.sprite.visible = highlight === null;
      if (label && highlight === null) {
        label.clock += dt;
        if (label.clock >= 0.5) {
          label.clock = 0;
          drawMachineLabel(label.canvas, machine, this.state.font);
          label.texture.needsUpdate = true;
        }
      }
    },
    remove() {
      this.el.removeObject3D("twin");
      this.state?.twin?.dispose();
    },
  };

  const plant: Component<Record<string, never>, { plant: PlantInstance; onTap: (event: PointerEvent) => void; down: { x: number; y: number } | null; onDown: (event: PointerEvent) => void }> = {
    schema: {},
    init() {
      const instance = createPlantModel(T);
      this.el.setObject3D("plant", instance.object);
      const raycaster = new T.Raycaster();
      const pointer = new T.Vector2();
      const state = {
        plant: instance,
        down: null as { x: number; y: number } | null,
        onDown: (event: PointerEvent) => {
          state.down = { x: event.clientX, y: event.clientY };
        },
        onTap: (event: PointerEvent) => {
          const { down } = state;
          state.down = null;
          if (event.target instanceof Element && event.target.closest("[data-ui]")) return;
          // Treat it as a tap only if the finger barely moved (otherwise it was a drag to rotate).
          if (!down || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 10) return;
          const scene = this.el.sceneEl;
          if (!scene.camera || !scene.canvas || !shown(this.el.object3D)) return;
          const rect = scene.canvas.getBoundingClientRect();
          pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
          raycaster.setFromCamera(pointer, scene.camera);
          const machineId = instance.pick(raycaster);
          if (machineId) this.el.emit("machine-selected", { machineId });
        },
      };
      this.state = state;
      window.addEventListener("pointerdown", state.onDown);
      window.addEventListener("pointerup", state.onTap);
    },
    tick(time, delta) {
      if (!shown(this.el.object3D)) return;
      const current = readPlant();
      const frame = readFrame(current.machines[0].spec.machineId);
      this.state.plant.tick(current, frame?.fraction ?? 0, time / 1000, Math.min(0.1, delta / 1000));
    },
    remove() {
      window.removeEventListener("pointerdown", this.state.onDown);
      window.removeEventListener("pointerup", this.state.onTap);
      this.el.removeObject3D("plant");
    },
  };

  // Drag to turn the model, pinch or scroll to scale it, double-tap to reset. Optional slow spin.
  type StageState = {
    yaw: number;
    scale: number;
    dragging: { x: number } | null;
    pinch: number | null;
    idle: number;
    lastTap: number;
    listeners: [string, EventListener][];
  };
  const stage: Component<{ autoRotate: boolean; minScale: number; maxScale: number }, StageState> = {
    schema: {
      autoRotate: { type: "boolean", default: false },
      minScale: { type: "number", default: 0.5 },
      maxScale: { type: "number", default: 2.5 },
    },
    init() {
      const state: StageState = { yaw: 0, scale: 1, dragging: null, pinch: null, idle: 3, lastTap: 0, listeners: [] };
      this.state = state;
      const data = this.data;
      const clampScale = (value: number) => Math.min(data.maxScale, Math.max(data.minScale, value));
      const onTouches = (event: TouchEvent) => {
        if (event.target instanceof Element && event.target.closest("[data-ui]")) return;
        if (event.touches.length === 2) {
          const distance = Math.hypot(event.touches[0].clientX - event.touches[1].clientX, event.touches[0].clientY - event.touches[1].clientY);
          if (state.pinch) state.scale = clampScale(state.scale * (distance / state.pinch));
          state.pinch = distance;
          state.dragging = null;
        } else if (event.touches.length === 1) {
          const x = event.touches[0].clientX;
          if (event.type === "touchstart") {
            const now = performance.now();
            if (now - state.lastTap < 300) {
              state.yaw = 0;
              state.scale = 1;
            }
            state.lastTap = now;
          } else if (state.dragging) {
            state.yaw += (x - state.dragging.x) * 0.008;
          }
          state.dragging = { x };
        }
        state.idle = 0;
      };
      const onTouchEnd = (event: TouchEvent) => {
        if (event.touches.length < 2) state.pinch = null;
        if (event.touches.length === 0) state.dragging = null;
      };
      const onMouseDown = (event: MouseEvent) => {
        if (event.target instanceof Element && event.target.closest("[data-ui]")) return;
        state.dragging = { x: event.clientX };
      };
      const onMouseMove = (event: MouseEvent) => {
        if (!state.dragging) return;
        state.yaw += (event.clientX - state.dragging.x) * 0.008;
        state.dragging = { x: event.clientX };
        state.idle = 0;
      };
      const onMouseUp = () => (state.dragging = null);
      const onWheel = (event: WheelEvent) => {
        if (event.target instanceof Element && event.target.closest("[data-ui]")) return;
        state.scale = clampScale(state.scale * (event.deltaY > 0 ? 0.92 : 1.08));
        state.idle = 0;
      };
      const canvasTarget = this.el.sceneEl;
      state.listeners = [
        ["touchstart", onTouches as EventListener],
        ["touchmove", onTouches as EventListener],
        ["touchend", onTouchEnd as EventListener],
        ["mousedown", onMouseDown as EventListener],
        ["mousemove", onMouseMove as EventListener],
        ["mouseup", onMouseUp as EventListener],
        ["wheel", onWheel as EventListener],
      ];
      for (const [name, listener] of state.listeners) {
        (name === "wheel" ? canvasTarget : window).addEventListener(name, listener, { passive: true });
      }
    },
    tick(_time, delta) {
      const state = this.state;
      state.idle += delta / 1000;
      if (this.data.autoRotate && state.idle > 3 && !state.dragging) state.yaw += (delta / 1000) * 0.18;
      this.el.object3D.rotation.y = state.yaw;
      this.el.object3D.scale.setScalar(state.scale);
    },
    remove() {
      for (const [name, listener] of this.state.listeners) {
        (name === "wheel" ? this.el.sceneEl : window).removeEventListener(name, listener);
      }
    },
  };

  aframe.registerComponent("forgesight-twin", twin);
  aframe.registerComponent("forgesight-plant", plant);
  aframe.registerComponent("twin-stage", stage);
}
