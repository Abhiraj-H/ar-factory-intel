"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Box, Camera, CameraOff, ChevronDown, ChevronUp, Factory, Gauge as GaugeIcon, Printer, TriangleAlert, X } from "lucide-react";
import { Gauge } from "./Gauge";
import { Field, SeverityBand, StateChip } from "./MachinePlate";
import { FaultButtons, RepairPanel, SpeedControl } from "./MachineControls";
import { alarmOf, severityRank } from "@/lib/alarms";
import { celsius, count, mmPerSecond, percent } from "@/lib/format";
import { PLANT_MARKER_ID, markerTargets } from "@/lib/markers";
import { specFor } from "@/lib/plant";
import { ATTENTION_RISK, CRITICAL_RISK, TEMPERATURE_LIMIT, VIBRATION_LIMIT } from "@/lib/risk";
import { useMachine, usePlant, useRepairGuide } from "@/lib/sim/store";
import { requestCameraInPageOrientation, tuneArSession } from "@/lib/twin/arjs";
import { useAFrame } from "@/lib/twin/useAFrame";

type CameraState = "requesting" | "ready" | "denied" | "unavailable" | "insecure";

const AR_SETTINGS = [
  "sourceType: webcam",
  "debugUIEnabled: false",
  "detectionMode: mono_and_matrix",
  "matrixCodeType: 3x3_PARITY65",
  "cameraParametersUrl: /vendor/camera_para.dat",
  "patternRatio: 0.5",
  // Sharper picture on screen; the tracker still works on a 640x480 copy.
  "sourceWidth: 1280",
  "sourceHeight: 960",
].join("; ");

function stopCamera() {
  const video = document.querySelector<HTMLVideoElement>("#arjs-video");
  (video?.srcObject as MediaStream | null)?.getTracks().forEach((track) => track.stop());
  video?.remove();
}

export function Scanner() {
  const [camera, setCamera] = useState<CameraState>("requesting");
  const engine = useAFrame(camera === "ready");
  const sceneRef = useRef<HTMLElement>(null);
  const focusRef = useRef<HTMLDivElement>(null);
  const [tracked, setTracked] = useState<string[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [plantPick, setPlantPick] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.add("scanning");
    const onCameraError = () => setCamera("denied");
    window.addEventListener("camera-error", onCameraError);
    return () => {
      document.documentElement.classList.remove("scanning");
      window.removeEventListener("camera-error", onCameraError);
      stopCamera();
    };
  }, []);

  const requestCamera = useCallback(async () => {
    if (!window.isSecureContext) return setCamera("insecure");
    if (!navigator.mediaDevices?.getUserMedia) return setCamera("unavailable");
    setCamera("requesting");
    requestCameraInPageOrientation();
    try {
      // Ask once up front so the browser prompt appears over our explanation, not a black screen.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
      stream.getTracks().forEach((track) => track.stop());
      setCamera("ready");
    } catch (error) {
      setCamera((error as DOMException)?.name === "NotFoundError" ? "unavailable" : "denied");
    }
  }, []);

  useEffect(() => {
    requestCamera();
  }, [requestCamera]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const targetOf = (event: Event) => (event.target as HTMLElement | null)?.dataset?.target;
    const onFound = (event: Event) => {
      const target = targetOf(event);
      if (!target) return;
      setTracked((list) => [target, ...list.filter((item) => item !== target)]);
      setFocus((current) => (current === PLANT_MARKER_ID && target === PLANT_MARKER_ID ? current : target));
      if (target !== PLANT_MARKER_ID) setPlantPick(null);
    };
    const onLost = (event: Event) => {
      const target = targetOf(event);
      if (target) setTracked((list) => list.filter((item) => item !== target));
    };
    const onPicked = (event: Event) => setPlantPick((event as CustomEvent<{ machineId: string }>).detail.machineId);
    scene.addEventListener("markerFound", onFound);
    scene.addEventListener("markerLost", onLost);
    scene.addEventListener("machine-selected", onPicked);
    const stopTuning = tuneArSession(scene);
    return () => {
      stopTuning();
      scene.removeEventListener("markerFound", onFound);
      scene.removeEventListener("markerLost", onLost);
      scene.removeEventListener("machine-selected", onPicked);
    };
  }, [engine, camera]);

  useEffect(() => {
    const scene = sceneRef.current;
    const focus = focusRef.current;
    if (!scene || !focus || tracked.length === 0) return;
    return followTag(scene, focus, tracked[0]);
  }, [engine, camera, tracked]);

  if (engine === "error") return <CameraGate state="engine" onRetry={requestCamera} />;
  if (camera !== "ready") return <CameraGate state={camera} onRetry={requestCamera} />;

  const locked = tracked.length > 0;
  const sheetMachine = focus === PLANT_MARKER_ID ? plantPick : focus;

  return (
    <>
      {engine === "ready" && (
        // Embedded: AR.js lines the canvas up with the camera video by resizing <body>, which a
        // full-screen A-Frame canvas (pinned to the viewport) would ignore and so look squashed.
        <a-scene
          ref={sceneRef}
          embedded=""
          vr-mode-ui="enabled: false"
          xr-mode-ui="enabled: false"
          loading-screen="enabled: false"
          device-orientation-permission-ui="enabled: false"
          renderer="antialias: true; alpha: true; colorManagement: true"
          shadow="type: pcfsoft"
          arjs={AR_SETTINGS}
        >
          <a-entity light="type: ambient; color: #ffffff; intensity: 0.35" />
          <a-entity light="type: hemisphere; color: #ffffff; groundColor: #8b908a; intensity: 0.6" />
          {markerTargets.map(({ targetId, code }) => (
            <a-marker
              key={targetId}
              type="barcode"
              value={String(code)}
              data-target={targetId}
              smooth="true"
              smooth-count="6"
              smooth-tolerance="0.01"
              smooth-threshold="2"
            >
              <a-entity twin-stage="">
                {targetId === PLANT_MARKER_ID ? (
                  <a-entity forgesight-plant="" scale="0.6 0.6 0.6" />
                ) : (
                  <a-entity forgesight-twin={`machine: ${targetId}`} />
                )}
              </a-entity>
            </a-marker>
          ))}
          <a-entity camera="" />
        </a-scene>
      )}

      <div ref={focusRef} className="scan-focus" data-on={locked || undefined} />
      {!locked && !focus && <div className="scan-reticle" aria-hidden="true" />}

      <div className="scanner-ui">
        <header className="plate scan-bar" data-ui data-dim={locked || undefined}>
          <a className="icon-button" href="/" aria-label="Back to the plant board">
            <ArrowLeft size={20} aria-hidden="true" />
          </a>
          <h1>
            Scanner
            <span className="stamp">
              {engine !== "ready" ? "Starting AR engine…" : locked ? `Tracking ${tracked[0] === PLANT_MARKER_ID ? "plant tag" : tracked[0]}` : "Looking for a tag"}
            </span>
          </h1>
          <span className="scan-status" data-live={engine === "ready" || undefined}>
            <i aria-hidden="true" /> {engine === "ready" ? "Live" : "Wait"}
          </span>
        </header>

        {focus === null ? (
          <section className="plate scan-hint" data-ui aria-live="polite">
            <h2>Point at a ForgeSight asset tag</h2>
            <p>Hold the phone 20 to 50 cm away with the whole black square in view. Each machine has its own tag.</p>
            <div className="control-row">
              <a className="button button-quiet button-small" href="/marker">
                <Printer size={16} aria-hidden="true" />
                Tags
              </a>
              <a className="button button-quiet button-small" href="/twin/PLANT">
                <Box size={16} aria-hidden="true" />
                3D without camera
              </a>
            </div>
          </section>
        ) : sheetMachine ? (
          <MachineSheet
            key={sheetMachine}
            machineId={sheetMachine}
            tracking={tracked.includes(focus)}
            onClose={() => (focus === PLANT_MARKER_ID ? setPlantPick(null) : setFocus(null))}
            closeLabel={focus === PLANT_MARKER_ID ? "Back to the plant" : "Close"}
          />
        ) : (
          <PlantSheet tracking={tracked.includes(PLANT_MARKER_ID)} onPick={setPlantPick} onClose={() => setFocus(null)} />
        )}
      </div>
    </>
  );
}

type SceneWithCamera = HTMLElement & { camera?: { matrixWorldInverse: unknown } & object; canvas?: HTMLCanvasElement };
type MarkerEntity = HTMLElement & { object3D: { visible: boolean; localToWorld: <T>(vector: T) => T } };

/** Keep the clear centre of the focus vignette on the tracked tag's machine as the phone moves. */
function followTag(scene: SceneWithCamera, focus: HTMLDivElement, targetId: string) {
  const three = (window as typeof window & { AFRAME?: { THREE: typeof import("three") } }).AFRAME?.THREE;
  const marker = scene.querySelector<MarkerEntity>(`a-marker[data-target="${targetId}"]`);
  if (!three || !marker) return;
  const point = new three.Vector3();
  let frame = 0;
  const update = () => {
    frame = requestAnimationFrame(update);
    const camera = scene.camera as unknown as import("three").Camera | undefined;
    if (!camera || !scene.canvas || !marker.object3D.visible) return;
    // Aim at the middle of the machine rather than the tag itself.
    point.set(0, 0.35, 0);
    marker.object3D.localToWorld(point);
    point.project(camera);
    const rect = scene.canvas.getBoundingClientRect();
    focus.style.setProperty("--fx", `${rect.left + ((point.x + 1) / 2) * rect.width}px`);
    focus.style.setProperty("--fy", `${rect.top + ((1 - point.y) / 2) * rect.height}px`);
  };
  update();
  return () => cancelAnimationFrame(frame);
}

function CompactFields({ machineId }: { machineId: string }) {
  const m = useMachine(machineId);
  return (
    <dl className="plate-fields">
      <Field label="Temp" value={m ? celsius(m.temperature) : "—"} alarm={m ? m.temperature >= TEMPERATURE_LIMIT : false}>
        <Gauge value={m ? (m.temperature - 20) / 90 : null} limit={(TEMPERATURE_LIMIT - 20) / 90} label="Temperature" />
      </Field>
      <Field label="Vibration" value={m ? mmPerSecond(m.vibration) : "—"} alarm={m ? m.vibration >= VIBRATION_LIMIT : false}>
        <Gauge value={m ? m.vibration / 8 : null} limit={VIBRATION_LIMIT / 8} label="Vibration" />
      </Field>
      <Field label="Risk" value={m ? percent(m.risk) : "—"} alarm={m?.status === "critical"}>
        <Gauge value={m?.risk ?? null} warn={ATTENTION_RISK} limit={CRITICAL_RISK} label="Failure risk" />
      </Field>
      <Field label="OEE" value={m ? percent(m.oee) : "—"}>
        <Gauge value={m?.oee ?? null} mark={0.85} label="OEE" />
      </Field>
    </dl>
  );
}

function MachineSheet({ machineId, tracking, onClose, closeLabel }: { machineId: string; tracking: boolean; onClose: () => void; closeLabel: string }) {
  const machine = useMachine(machineId);
  const guide = useRepairGuide();
  const spec = specFor(machineId);
  const [panel, setPanel] = useState<"none" | "fault" | "speed" | "details">("none");
  if (!spec) return null;
  const severity = machine ? alarmOf(machine).severity : "normal";
  const repairing = guide?.machineId === machineId;
  const busy = !machine || machine.state === "fault" || machine.state === "maintenance" || machine.condition !== null;
  const toggle = (next: typeof panel) => setPanel(panel === next ? "none" : next);

  // A peek by default (about a quarter of the screen) so the twin on the tag stays in view.
  return (
    <section className="plate scan-sheet" data-ui data-severity={severity} aria-label={`${spec.name} readings`}>
      {!repairing && <SeverityBand machine={machine} />}
      <header className="plate-head">
        <div>
          <h2>{spec.name}</h2>
          <p className="stamp">
            {spec.machineId} ·{" "}
            <span className="scan-tracking" data-lost={!tracking || undefined}>{tracking ? "Tracking" : "Tag out of view"}</span>
          </p>
        </div>
        <StateChip machine={machine} />
        <button type="button" className="icon-button" onClick={onClose} aria-label={closeLabel}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      {/* While repairing, the step card is all the sheet shows, so the machine stays in view. */}
      {!repairing && <Readout machineId={machineId} />}
      {panel === "details" && !repairing && <CompactFields machineId={machineId} />}
      {machine && repairing && (
        <div className="plate-section">
          <RepairPanel machine={machine} compact />
        </div>
      )}
      {machine && !repairing && (
        <>
          {panel === "fault" && <FaultButtons machine={machine} layout="menu" onDone={() => setPanel("none")} />}
          {panel === "speed" && (
            <div className="plate-section">
              <SpeedControl machine={machine} />
            </div>
          )}
          <div className="sheet-actions">
            <button type="button" className="button button-quiet button-small" disabled={busy} aria-expanded={panel === "fault"} onClick={() => toggle("fault")}>
              <TriangleAlert size={16} aria-hidden="true" />
              Simulate
            </button>
            <button type="button" className="button button-quiet button-small" aria-expanded={panel === "speed"} onClick={() => toggle("speed")}>
              <GaugeIcon size={16} aria-hidden="true" />
              Speed
            </button>
            <RepairPanel machine={machine} compact />
            <button type="button" className="icon-button" aria-expanded={panel === "details"} aria-label={panel === "details" ? "Hide gauges" : "Show gauges"} onClick={() => toggle("details")}>
              {panel === "details" ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/** One ruled line of the readings that matter most, for the peek state of the sheet. */
function Readout({ machineId }: { machineId: string }) {
  const m = useMachine(machineId);
  return (
    <dl className="sheet-readout">
      <div data-alarm={m && m.temperature >= TEMPERATURE_LIMIT ? true : undefined}><dt>Temp</dt><dd>{m ? celsius(m.temperature) : "—"}</dd></div>
      <div data-alarm={m && m.vibration >= VIBRATION_LIMIT ? true : undefined}><dt>Vib</dt><dd>{m ? mmPerSecond(m.vibration) : "—"}</dd></div>
      <div data-alarm={m?.status === "critical" || undefined}><dt>Risk</dt><dd>{m ? percent(m.risk) : "—"}</dd></div>
      <div><dt>OEE</dt><dd>{m ? percent(m.oee) : "—"}</dd></div>
    </dl>
  );
}

function PlantSheet({ tracking, onPick, onClose }: { tracking: boolean; onPick: (machineId: string) => void; onClose: () => void }) {
  const plant = usePlant();
  const alarms = (plant?.machines ?? [])
    .map((machine) => ({ machine, alarm: alarmOf(machine) }))
    .filter(({ alarm }) => alarm.severity !== "normal")
    .sort((a, b) => severityRank[a.alarm.severity] - severityRank[b.alarm.severity])
    .slice(0, 3);
  return (
    <section className="plate scan-sheet" data-ui aria-label="Plant overview">
      <header className="plate-head">
        <div>
          <h2>Plant 04 floor</h2>
          <p className="stamp">
            <span className="scan-tracking" data-lost={!tracking || undefined}>{tracking ? "Tap a machine to inspect it" : "Tag out of view"}</span>
          </p>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <dl className="plate-fields">
        <Field label="OEE" value={plant ? percent(plant.totals.oee) : "—"} />
        <Field label="Good parts" value={plant ? count(plant.totals.good) : "—"} />
        <Field label="Alarms" value={plant ? String(plant.totals.alarms) : "—"} alarm={(plant?.totals.alarms ?? 0) > 0} />
        <Field label="Stopped" value={plant ? String(plant.totals.stopped) : "—"} />
      </dl>
      {alarms.length > 0 && (
        <div className="fault-menu">
          {alarms.map(({ machine, alarm }) => (
            <button key={machine.machineId} type="button" className="button button-quiet button-small" onClick={() => onPick(machine.machineId)}>
              <span className="stamp">{machine.machineId.slice(-2)}</span> {machine.name}: {alarm.text}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

const gateCopy: Record<Exclude<CameraState, "ready"> | "engine", { title: string; body: string }> = {
  requesting: { title: "Starting the camera", body: "Allow camera access when your browser asks. The picture never leaves your phone." },
  denied: { title: "Camera access is blocked", body: "Allow the camera for this site in your browser's settings, then try again." },
  unavailable: { title: "No camera found", body: "This device has no camera the browser can use. You can still explore every twin in 3D." },
  insecure: { title: "The camera needs a secure link", body: "Phones only allow the camera on https. Open the scanner from the deployed site rather than a local network address." },
  engine: { title: "The AR engine did not load", body: "Check your connection and try again, or explore the twins in 3D without the camera." },
};

function CameraGate({ state, onRetry }: { state: Exclude<CameraState, "ready"> | "engine"; onRetry: () => void }) {
  const copy = gateCopy[state];
  const Icon = state === "requesting" ? Camera : CameraOff;
  return (
    <main className="camera-gate">
      <section className="plate" aria-live="polite">
        <Icon size={28} aria-hidden="true" />
        <h1>{copy.title}</h1>
        <p>{copy.body}</p>
        <div className="control-row">
          {state !== "requesting" && state !== "insecure" && state !== "unavailable" && (
            <button type="button" className="button button-primary" onClick={state === "engine" ? () => window.location.reload() : onRetry}>
              <Camera size={18} aria-hidden="true" />
              Try again
            </button>
          )}
          <a className="button button-quiet" href="/twin/PLANT">
            <Factory size={18} aria-hidden="true" />
            3D twins instead
          </a>
          <a className="button button-quiet" href="/">
            Plant board
          </a>
        </div>
      </section>
    </main>
  );
}
