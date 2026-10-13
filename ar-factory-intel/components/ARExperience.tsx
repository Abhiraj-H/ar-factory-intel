"use client";

import Link from "next/link";
import Script from "next/script";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KPIPanel } from "./KPIPanel";
import type { Machine, MachineStatus } from "@/lib/types";

type LiveMetrics = Pick<
  Machine,
  | "temperature"
  | "vibration"
  | "production"
  | "oee"
  | "downtimeMinutes"
  | "failureProbability"
  | "status"
>;

type CameraState =
  | "idle"
  | "requesting"
  | "granted"
  | "ready"
  | "denied"
  | "unavailable";

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
const score = (temp: number, vibration: number, oee: number) =>
  Number(
    clamp(
      0.4 * clamp((temp - 45) / 50) +
        0.3 * clamp((vibration - 0.5) / 5.5) +
        0.3 * (1 - oee),
    ).toFixed(2),
  );
const statusFor = (risk: number): MachineStatus =>
  risk >= 0.58 ? "critical" : risk >= 0.35 ? "attention" : "healthy";

export function ARExperience({ machineId }: { machineId: string }) {
  const [machine, setMachine] = useState<Machine | null>(null);
  const [live, setLive] = useState<LiveMetrics | null>(null);
  const [markerFound, setMarkerFound] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [aframeReady, setAframeReady] = useState(false);
  const [arjsReady, setArjsReady] = useState(false);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [zoomLevel, setZoomLevel] = useState(100);
  const [error, setError] = useState(false);
  const tick = useRef(0);
  const textureRef = useRef<HTMLCanvasElement>(null);
  const sceneWrapRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef({
    scale: 1,
    yaw: 0,
    pitch: 0,
    distance: 0,
    x: 0,
    y: 0,
    lastTap: 0,
  });

  const applyDashboardTransform = useCallback(() => {
    const layer = document.querySelector("#dashboard-gesture-layer") as
      | (Element & {
          object3D?: {
            scale: { set: (x: number, y: number, z: number) => void };
            rotation: { x: number; y: number };
          };
        })
      | null;
    if (!layer?.object3D) return;
    const gesture = gestureRef.current;
    layer.object3D.scale.set(gesture.scale, gesture.scale, gesture.scale);
    layer.object3D.rotation.x = gesture.pitch;
    layer.object3D.rotation.y = gesture.yaw;
    setZoomLevel(Math.round(gesture.scale * 100));
  }, []);

  const resetDashboardView = useCallback(() => {
    gestureRef.current = {
      ...gestureRef.current,
      scale: 1,
      yaw: 0,
      pitch: 0,
      distance: 0,
    };
    applyDashboardTransform();
  }, [applyDashboardTransform]);

  const requestCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState("unavailable");
      return;
    }

    setCameraState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } },
      });
      stream.getTracks().forEach((track) => track.stop());
      setCameraState("granted");
    } catch {
      setCameraState("denied");
    }
  }, []);

  useEffect(() => {
    requestCamera();
  }, [requestCamera]);

  useEffect(() => {
    Promise.all([
      fetch(`/api/machines?id=${encodeURIComponent(machineId)}`).then(
        (response) => {
          if (!response.ok) throw new Error("Machine not found");
          return response.json();
        },
      ),
      fetch(`/api/predict?id=${encodeURIComponent(machineId)}`).then((response) =>
        response.json(),
      ),
    ])
      .then(([machineData, prediction]) => {
        setMachine(machineData);
        setLive({
          temperature: machineData.temperature,
          vibration: machineData.vibration,
          production: machineData.production,
          oee: machineData.oee,
          downtimeMinutes: machineData.downtimeMinutes,
          failureProbability: prediction.failureProbability,
          status: prediction.status,
        });
      })
      .catch(() => setError(true));
  }, [machineId]);

  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => {
      tick.current += 1;
      setLive((current) => {
        if (!current) return current;
        const anomaly = tick.current % 10 >= 7;
        const baseTemp = machine?.temperature ?? current.temperature;
        const baseVibration = machine?.vibration ?? current.vibration;
        const temperature =
          baseTemp + Math.sin(tick.current / 2) * 1.8 + (anomaly ? 25 : 0);
        const vibration =
          baseVibration +
          Math.cos(tick.current / 2.4) * 0.18 +
          (anomaly ? 2.4 : 0);
        const failureProbability = score(temperature, vibration, current.oee);
        return {
          ...current,
          temperature,
          vibration,
          production: current.production + Math.floor(2 + Math.random() * 4),
          failureProbability,
          status: statusFor(failureProbability),
        };
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [live === null, machine]);

  const registerAFrameComponents = useCallback(() => {
    const runtime = window as typeof window & {
      AFRAME?: {
        components: Record<string, unknown>;
        registerComponent: (name: string, definition: object) => void;
        THREE: { Vector3: new () => object };
      };
    };
    const aframe = runtime.AFRAME;
    if (!aframe) return;

    if (!aframe.components["face-camera"]) {
      aframe.registerComponent("face-camera", {
        tick(this: {
          el: {
            sceneEl?: { camera?: { getWorldPosition: (target: object) => object } };
            object3D: { lookAt: (target: object) => void };
          };
        }) {
          const camera = this.el.sceneEl?.camera;
          if (!camera) return;
          const cameraPosition = camera.getWorldPosition(new aframe.THREE.Vector3());
          this.el.object3D.lookAt(cameraPosition);
        },
      });
    }
    setAframeReady(true);
  }, []);

  useEffect(() => {
    if (!arjsReady || (cameraState !== "granted" && cameraState !== "ready")) return;

    let attempts = 0;
    const connectVideo = () => {
      attempts += 1;
      const video = document.querySelector<HTMLVideoElement>("#arjs-video");
      if (video && sceneWrapRef.current) {
        if (video.parentElement !== sceneWrapRef.current) {
          sceneWrapRef.current.prepend(video);
        }
        const syncCameraFrame = () => {
          const viewportWidth = window.innerWidth;
          const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
          const videoWidth = video.videoWidth || 640;
          const videoHeight = video.videoHeight || 480;
          const videoRatio = videoWidth / videoHeight;
          const viewportRatio = viewportWidth / viewportHeight;
          const frameWidth = viewportRatio > videoRatio
            ? viewportHeight * videoRatio
            : viewportWidth;
          const frameHeight = viewportRatio > videoRatio
            ? viewportHeight
            : viewportWidth / videoRatio;
          sceneWrapRef.current?.style.setProperty("--camera-frame-width", `${frameWidth}px`);
          sceneWrapRef.current?.style.setProperty("--camera-frame-height", `${frameHeight}px`);
        };
        video.setAttribute("playsinline", "true");
        video.muted = true;
        syncCameraFrame();
        video.addEventListener("loadedmetadata", syncCameraFrame, { once: true });
        window.addEventListener("resize", syncCameraFrame, { once: true });
        void video.play().catch(() => undefined);
        if (video.readyState >= 2 || video.srcObject) {
          setCameraState("ready");
          window.clearInterval(watcher);
        }
      }
      if (attempts >= 48) window.clearInterval(watcher);
    };

    const watcher = window.setInterval(connectVideo, 250);
    connectVideo();
    return () => window.clearInterval(watcher);
  }, [arjsReady, cameraState]);

  useEffect(() => {
    const surface = sceneWrapRef.current;
    if (!surface || !markerFound) return;

    const distance = (touches: TouchList) =>
      Math.hypot(
        touches[0].clientX - touches[1].clientX,
        touches[0].clientY - touches[1].clientY,
      );
    const onTouchStart = (event: TouchEvent) => {
      const gesture = gestureRef.current;
      if (event.touches.length === 2) {
        gesture.distance = distance(event.touches);
      } else if (event.touches.length === 1) {
        const now = Date.now();
        if (now - gesture.lastTap < 300) resetDashboardView();
        gesture.lastTap = now;
        gesture.x = event.touches[0].clientX;
        gesture.y = event.touches[0].clientY;
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      const gesture = gestureRef.current;
      if (event.touches.length === 2) {
        event.preventDefault();
        const nextDistance = distance(event.touches);
        if (gesture.distance > 0) {
          gesture.scale = clamp(gesture.scale * (nextDistance / gesture.distance), 0.6, 2.2);
          applyDashboardTransform();
        }
        gesture.distance = nextDistance;
      } else if (event.touches.length === 1) {
        event.preventDefault();
        const nextX = event.touches[0].clientX;
        const nextY = event.touches[0].clientY;
        gesture.yaw += (nextX - gesture.x) * 0.006;
        gesture.pitch = clamp(gesture.pitch + (nextY - gesture.y) * 0.004, -0.5, 0.5);
        gesture.x = nextX;
        gesture.y = nextY;
        applyDashboardTransform();
      }
    };
    const onTouchEnd = () => {
      gestureRef.current.distance = 0;
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      gestureRef.current.scale = clamp(
        gestureRef.current.scale * (event.deltaY > 0 ? 0.92 : 1.08),
        0.6,
        2.2,
      );
      applyDashboardTransform();
    };
    let mouseDragging = false;
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      mouseDragging = true;
      gestureRef.current.x = event.clientX;
      gestureRef.current.y = event.clientY;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!mouseDragging || event.pointerType !== "mouse") return;
      const gesture = gestureRef.current;
      gesture.yaw += (event.clientX - gesture.x) * 0.006;
      gesture.pitch = clamp(gesture.pitch + (event.clientY - gesture.y) * 0.004, -0.5, 0.5);
      gesture.x = event.clientX;
      gesture.y = event.clientY;
      applyDashboardTransform();
    };
    const onPointerUp = () => {
      mouseDragging = false;
    };

    surface.addEventListener("touchstart", onTouchStart, { passive: false });
    surface.addEventListener("touchmove", onTouchMove, { passive: false });
    surface.addEventListener("touchend", onTouchEnd);
    surface.addEventListener("wheel", onWheel, { passive: false });
    surface.addEventListener("pointerdown", onPointerDown);
    surface.addEventListener("pointermove", onPointerMove);
    surface.addEventListener("pointerup", onPointerUp);
    surface.addEventListener("pointerleave", onPointerUp);
    surface.addEventListener("dblclick", resetDashboardView);
    return () => {
      surface.removeEventListener("touchstart", onTouchStart);
      surface.removeEventListener("touchmove", onTouchMove);
      surface.removeEventListener("touchend", onTouchEnd);
      surface.removeEventListener("wheel", onWheel);
      surface.removeEventListener("pointerdown", onPointerDown);
      surface.removeEventListener("pointermove", onPointerMove);
      surface.removeEventListener("pointerup", onPointerUp);
      surface.removeEventListener("pointerleave", onPointerUp);
      surface.removeEventListener("dblclick", resetDashboardView);
    };
  }, [markerFound, applyDashboardTransform, resetDashboardView]);

  useEffect(() => {
    if (!arjsReady || (cameraState !== "granted" && cameraState !== "ready")) return;
    let cleanup: (() => void) | undefined;
    let attempts = 0;
    const attach = () => {
      attempts += 1;
      const marker = document.querySelector("#machine-marker");
      if (!marker) return;
      const found = () => setMarkerFound(true);
      const lost = () => setMarkerFound(false);
      marker.addEventListener("markerFound", found);
      marker.addEventListener("markerLost", lost);
      cleanup = () => {
        marker.removeEventListener("markerFound", found);
        marker.removeEventListener("markerLost", lost);
      };
      window.clearInterval(watcher);
    };
    const watcher = window.setInterval(() => {
      if (attempts >= 40) window.clearInterval(watcher);
      else attach();
    }, 250);
    attach();
    return () => {
      window.clearInterval(watcher);
      cleanup?.();
    };
  }, [arjsReady, cameraState]);

  useEffect(() => {
    return () => {
      const video = document.querySelector<HTMLVideoElement>("#arjs-video");
      const stream = video?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
      video?.remove();
    };
  }, []);

  useEffect(() => {
    if (!machine || !live || !textureRef.current) return;
    drawMarkerDashboard(textureRef.current, machine, live);

    const plane = document.querySelector("#dashboard-plane") as
      | (Element & {
          getObject3D?: (name: string) => {
            material?: { map?: { needsUpdate: boolean } };
          };
        })
      | null;
    const texture = plane?.getObject3D?.("mesh")?.material?.map;
    if (texture) texture.needsUpdate = true;
  }, [machine, live]);

  const liveStatus = useMemo(() => live?.status ?? "healthy", [live?.status]);
  const cameraReady = cameraState === "ready";
  const sceneEnabled =
    (cameraState === "granted" || cameraReady) && aframeReady && arjsReady;

  if (error) {
    return (
      <main className="ar-error">
        <strong>Machine not found</strong>
        <Link href="/">Return to fleet</Link>
      </main>
    );
  }

  return (
    <main className={`ar-shell ar-${liveStatus} ${cameraReady ? "camera-active" : ""}`}>
      <Script
        src="https://aframe.io/releases/1.6.0/aframe.min.js"
        strategy="afterInteractive"
        onReady={registerAFrameComponents}
      />
      {aframeReady && (
        <Script
          src="https://cdn.jsdelivr.net/gh/AR-js-org/AR.js@3.4.7/aframe/build/aframe-ar.js"
          strategy="afterInteractive"
          onReady={() => setArjsReady(true)}
        />
      )}

      <canvas
        ref={textureRef}
        id="machine-dashboard-texture"
        className="ar-texture-canvas"
        width="1024"
        height="720"
        aria-hidden="true"
      />

      <div ref={sceneWrapRef} className="ar-scene-wrap" aria-hidden="true">
        {sceneEnabled && (
          <a-scene
            embedded
            vr-mode-ui="enabled: false"
            renderer="antialias: true; alpha: true; colorManagement: true"
            arjs="sourceType: webcam; debugUIEnabled: false; detectionMode: mono; trackingMethod: best;"
          >
            <a-marker
              id="machine-marker"
              type="pattern"
              url={`/markers/${machineId}.patt`}
              pattern-ratio="0.5"
              smooth="true"
              smooth-count="10"
              smooth-tolerance="0.01"
              smooth-threshold="5"
            >
              <a-ring
                color={liveStatus === "critical" ? "#ff5d4d" : "#38e7c2"}
                radius-inner="0.49"
                radius-outer="0.52"
                rotation="-90 0 0"
              />
              {machine && live && <SpatialARDashboard machine={machine} live={live} />}
            </a-marker>
            <a-entity camera />
          </a-scene>
        )}
      </div>

      <header className="ar-topbar">
        <Link href="/" className="ar-back" aria-label="Back to machine list">←</Link>
        <div>
          <span>AR INSPECTION</span>
          <strong>{machine?.machineId ?? "Connecting…"}</strong>
        </div>
        <div className={`camera-live camera-${cameraState}`}>
          <i /> {cameraReady ? "LIVE" : cameraState === "denied" ? "BLOCKED" : "STARTING"}
        </div>
      </header>

      {cameraState !== "ready" && !demoMode && (
        <section className="camera-gate">
          <div className="camera-glyph" aria-hidden="true"><i /></div>
          <h1>
            {cameraState === "denied"
              ? "Camera permission is blocked"
              : cameraState === "unavailable"
                ? "Camera is unavailable"
                : "Starting rear camera"}
          </h1>
          <p>
            {cameraState === "denied"
              ? "Allow Camera in this site's browser permissions, then try again."
              : "Allow camera access when your browser asks."}
          </p>
          <div className="scan-actions">
            <button onClick={requestCamera} disabled={cameraState === "requesting"}>
              {cameraState === "requesting" ? "Requesting…" : "Start camera"}
            </button>
            <button className="muted-action" onClick={() => setDemoMode(true)}>
              Preview without AR
            </button>
          </div>
        </section>
      )}

      {cameraReady && !markerFound && !demoMode && (
        <section className="scan-guide">
          <div className="scan-frame"><i /><i /><i /><i /><span /></div>
          <h1>Align the machine marker</h1>
          <p>Keep the full {machineId} marker inside the frame.</p>
          <div className="scan-actions">
            <Link href={`/marker/${machineId}`} target="_blank">Open marker</Link>
            <button onClick={() => setDemoMode(true)}>Preview dashboard</button>
          </div>
        </section>
      )}

      {markerFound && (
        <div className="marker-lock-controls">
          <div className="tracking-label"><i /> TARGET LOCKED · DASHBOARD ANCHORED</div>
          <div className="ar-gesture-help">
            <span>Pinch to zoom</span>
            <span>Drag to rotate</span>
            <strong>{zoomLevel}%</strong>
          </div>
          <div className="marker-buttons">
            <button onClick={resetDashboardView}>Reset view</button>
            <button onClick={() => setDetailsOpen(true)}>Open full details</button>
          </div>
        </div>
      )}

      {demoMode && machine && live && (
        <div className="panel-anchor">
          <div className="tracking-label"><i /> SCREEN PREVIEW · AR MARKER NOT REQUIRED</div>
          <KPIPanel machine={machine} live={live} />
        </div>
      )}

      {detailsOpen && machine && live && (
        <div className="ar-details-backdrop">
          <button className="close-details" onClick={() => setDetailsOpen(false)} aria-label="Close full details">×</button>
          <div className="panel-anchor details-panel">
            <KPIPanel machine={machine} live={live} />
          </div>
        </div>
      )}

      {demoMode && (
        <button className="exit-demo" onClick={() => setDemoMode(false)}>Exit preview</button>
      )}

      <footer className="ar-footer">
        <span>CAM 01</span>
        <span>{cameraLabel(cameraState, arjsReady)}</span>
        <span>{markerFound ? "TRACKING" : "SEARCHING"}</span>
      </footer>
    </main>
  );
}

function SpatialARDashboard({ machine, live }: { machine: Machine; live: LiveMetrics }) {
  const accent =
    live.status === "critical"
      ? "#ff5d4d"
      : live.status === "attention"
        ? "#f5aa41"
        : "#38e7c2";
  const trend = machine.history.slice(-7).map((item) => item.temperature);
  const low = Math.min(...trend) - 2;
  const high = Math.max(...trend) + 2;
  const range = Math.max(1, high - low);
  const xPositions = [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42];

  return (
    <a-entity
      id="dashboard-rig"
      position="0 0.88 0"
      scale="0.01 0.01 0.01"
      face-camera=""
      animation__open="property: scale; to: 1 1 1; dur: 650; easing: easeOutBack"
      animation__float="property: position; from: 0 0.86 0; to: 0 0.91 0; dir: alternate; dur: 1800; easing: easeInOutSine; loop: true"
    >
      <a-entity id="dashboard-gesture-layer">
      <a-box
        width="1.54"
        height="1.1"
        depth="0.055"
        position="0 0 -0.045"
        material="color: #071116; opacity: 0.72; transparent: true; metalness: 0.28; roughness: 0.3"
      />
      <a-box width="1.55" height="0.018" depth="0.075" position="0 0.55 -0.005" color={accent} />
      <a-box width="0.018" height="1.08" depth="0.075" position="-0.77 0 -0.005" color={accent} opacity="0.72" />
      <a-plane
        id="dashboard-plane"
        material="shader: flat; src: #machine-dashboard-texture; transparent: true; side: double; alphaTest: 0.01"
        width="1.5"
        height="1.055"
        position="0 0 0"
      />

      <a-entity position="0 -0.69 0.12">
        <a-box width="1.08" height="0.035" depth="0.24" position="0 -0.025 -0.02" material="color: #0b1a20; opacity: 0.82; transparent: true; metalness: 0.5" />
        {trend.map((value, index) => {
          const height = 0.1 + ((value - low) / range) * 0.35;
          const color = index === trend.length - 1 ? accent : index > 3 ? "#f5aa41" : "#38bde7";
          return (
            <a-box
              key={`${machine.machineId}-${index}`}
              width="0.095"
              height={height.toFixed(3)}
              depth="0.13"
              position={`${xPositions[index]} ${(height / 2).toFixed(3)} 0`}
              material={`color: ${color}; opacity: 0.88; transparent: true; metalness: 0.22; roughness: 0.24`}
              animation__pulse={`property: scale; from: 1 0.94 1; to: 1 1.06 1; dir: alternate; dur: ${1050 + index * 90}; loop: true; easing: easeInOutSine`}
            />
          );
        })}
        <a-text value="LIVE TREND" align="center" color="#c8d7dc" width="1.4" position="0 -0.1 0.13" />
      </a-entity>

      <a-entity position="-1.01 0.16 -0.02" rotation="0 13 0">
        <a-box width="0.42" height="0.48" depth="0.045" material="color: #0b1820; opacity: 0.68; transparent: true; metalness: 0.3" />
        <a-plane width="0.39" height="0.45" position="0 0 0.026" material="color: #102630; opacity: 0.34; transparent: true" />
        <a-text value="TEMPERATURE" align="center" color="#8fa6ae" width="0.72" position="0 0.14 0.04" />
        <a-text value={`${live.temperature.toFixed(1)} C`} align="center" color={live.temperature >= 82 ? "#ff5d4d" : "#ffffff"} width="1.05" position="0 0.005 0.04" />
        <a-box width="0.3" height="0.025" depth="0.025" position="0 -0.145 0.045" color="#20343c" />
        <a-box width={(0.3 * clamp(live.temperature / 100)).toFixed(3)} height="0.025" depth="0.032" position={`${(-0.15 + 0.15 * clamp(live.temperature / 100)).toFixed(3)} -0.145 0.055`} color={accent} />
      </a-entity>

      <a-entity position="1.01 0.16 -0.02" rotation="0 -13 0">
        <a-box width="0.42" height="0.48" depth="0.045" material="color: #0b1820; opacity: 0.68; transparent: true; metalness: 0.3" />
        <a-plane width="0.39" height="0.45" position="0 0 0.026" material="color: #102630; opacity: 0.34; transparent: true" />
        <a-text value="FAILURE RISK" align="center" color="#8fa6ae" width="0.72" position="0 0.14 0.04" />
        <a-text value={`${Math.round(live.failureProbability * 100)}%`} align="center" color={accent} width="1.18" position="0 0.005 0.04" />
        <a-torus
          color={accent}
          radius="0.15"
          radius-tubular="0.008"
          position="0 0 0.055"
          animation__spin="property: rotation; to: 0 0 360; dur: 9000; loop: true; easing: linear"
        />
      </a-entity>

      <a-entity position="-0.98 -0.37 -0.08" rotation="0 13 0">
        <a-box width="0.36" height="0.22" depth="0.04" material="color: #0b1820; opacity: 0.62; transparent: true" />
        <a-text value="VIBRATION" align="center" color="#8fa6ae" width="0.58" position="0 0.045 0.03" />
        <a-text value={`${live.vibration.toFixed(1)} mm/s`} align="center" color="#ffffff" width="0.72" position="0 -0.05 0.03" />
      </a-entity>
      <a-entity position="0.98 -0.37 -0.08" rotation="0 -13 0">
        <a-box width="0.36" height="0.22" depth="0.04" material="color: #0b1820; opacity: 0.62; transparent: true" />
        <a-text value="DOWNTIME" align="center" color="#8fa6ae" width="0.58" position="0 0.045 0.03" />
        <a-text value={`${live.downtimeMinutes} min`} align="center" color="#ffffff" width="0.72" position="0 -0.05 0.03" />
      </a-entity>

      <a-ring
        color={accent}
        radius-inner="0.79"
        radius-outer="0.802"
        opacity="0.38"
        position="0 0 -0.12"
        animation__spin="property: rotation; to: 0 0 -360; dur: 18000; loop: true; easing: linear"
      />
      </a-entity>
    </a-entity>
  );
}

function cameraLabel(state: CameraState, arjsReady: boolean) {
  if (state === "ready") return "Camera streaming";
  if (state === "denied") return "Permission required";
  if (state === "unavailable") return "No camera API";
  if (state === "granted" && !arjsReady) return "Loading AR engine";
  return "Starting camera";
}

function drawMarkerDashboard(
  canvas: HTMLCanvasElement,
  machine: Machine,
  live: LiveMetrics,
) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const width = canvas.width;
  const height = canvas.height;
  const accent =
    live.status === "critical"
      ? "#ff5d4d"
      : live.status === "attention"
        ? "#f5aa41"
        : "#38e7c2";

  context.clearRect(0, 0, width, height);
  const glass = context.createLinearGradient(0, 0, width, height);
  glass.addColorStop(0, "rgba(5, 17, 22, 0.88)");
  glass.addColorStop(0.56, "rgba(9, 21, 27, 0.72)");
  glass.addColorStop(1, "rgba(4, 11, 15, 0.88)");
  context.fillStyle = glass;
  context.beginPath();
  context.roundRect(10, 10, width - 20, height - 20, 28);
  context.fill();
  context.strokeStyle = "#526168";
  context.lineWidth = 4;
  context.stroke();
  context.fillStyle = accent;
  context.fillRect(10, 10, width - 20, 10);

  context.font = "600 22px monospace";
  context.fillStyle = "#67c9ff";
  context.fillText(`${machine.line}  ·  LIVE ASSET`, 56, 66);
  context.font = "700 42px Arial";
  context.fillStyle = "#f3f6f5";
  context.fillText(machine.name.toUpperCase(), 56, 120);
  context.font = "500 20px monospace";
  context.fillStyle = "#819098";
  context.fillText(machine.machineId, 56, 154);

  context.fillStyle = `${accent}25`;
  context.strokeStyle = accent;
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(690, 52, 276, 62, 8);
  context.fill();
  context.stroke();
  context.fillStyle = accent;
  context.beginPath();
  context.arc(720, 83, 7, 0, Math.PI * 2);
  context.fill();
  context.font = "700 20px monospace";
  context.fillText(
    live.status === "critical" ? "FAILURE RISK HIGH" : live.status.toUpperCase(),
    744,
    91,
  );

  if (live.status === "critical") {
    context.fillStyle = "rgba(255, 93, 77, 0.16)";
    context.fillRect(30, 176, width - 60, 58);
    context.fillStyle = "#ffaca4";
    context.font = "700 21px Arial";
    context.fillText("!  ABNORMAL TEMPERATURE / VIBRATION", 56, 213);
  }

  const startY = live.status === "critical" ? 272 : 206;
  metricBlock(context, 56, startY, "PRODUCTION", live.production.toLocaleString(), `Target ${machine.target.toLocaleString()}`);
  metricBlock(context, 380, startY, "OEE", `${Math.round(live.oee * 100)}%`, "Overall equipment effectiveness");
  metricBlock(context, 704, startY, "FAILURE RISK", `${Math.round(live.failureProbability * 100)}%`, "Next 24 hours", accent);

  const secondY = startY + 150;
  metricBlock(context, 56, secondY, "TEMPERATURE", `${live.temperature.toFixed(1)}°C`, live.temperature >= 82 ? "Above safe range" : "Within range", live.temperature >= 82 ? "#ff5d4d" : undefined);
  metricBlock(context, 380, secondY, "VIBRATION", `${live.vibration.toFixed(1)} mm/s`, live.vibration >= 4 ? "Above safe range" : "Within range", live.vibration >= 4 ? "#ff5d4d" : undefined);
  metricBlock(context, 704, secondY, "DOWNTIME", `${live.downtimeMinutes} min`, "Current shift");

  const chartTop = secondY + 150;
  context.fillStyle = "#7c8a91";
  context.font = "600 18px monospace";
  context.fillText("14-DAY TEMPERATURE TREND", 56, chartTop);
  context.strokeStyle = "#263238";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(56, chartTop + 30);
  context.lineTo(966, chartTop + 30);
  context.stroke();

  const values = machine.history.map((point) => point.temperature);
  const min = Math.min(...values) - 2;
  const max = Math.max(...values) + 2;
  context.strokeStyle = accent;
  context.lineWidth = 6;
  context.lineJoin = "round";
  context.beginPath();
  values.forEach((value, index) => {
    const x = 56 + (index / (values.length - 1)) * 910;
    const y = chartTop + 118 - ((value - min) / (max - min)) * 70;
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();
}

function metricBlock(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  value: string,
  note: string,
  color = "#f3f6f5",
) {
  context.fillStyle = "#718087";
  context.font = "600 18px monospace";
  context.fillText(label, x, y);
  context.fillStyle = color;
  context.font = "700 40px monospace";
  context.fillText(value, x, y + 50);
  context.fillStyle = color === "#f3f6f5" ? "#718087" : color;
  context.font = "500 17px Arial";
  context.fillText(note, x, y + 82);
}
