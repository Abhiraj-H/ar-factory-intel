"use client";

import { useEffect, useRef, useState } from "react";
import { PLANT_MARKER_ID } from "@/lib/markers";
import { useAFrame } from "@/lib/twin/useAFrame";

/** A camera-free 3D view of one machine's twin, or of the whole plant, for laptops and projectors. */
export function TwinViewer({ targetId, onSelect }: { targetId: string; onSelect?: (machineId: string) => void }) {
  const status = useAFrame(false);
  // Pull the camera back on narrow screens so the whole plant fits across.
  const [narrow, setNarrow] = useState(false);
  useEffect(() => setNarrow(window.innerWidth < 700), []);
  const plantRef = useRef<HTMLElement>(null);
  const isPlant = targetId === PLANT_MARKER_ID;

  useEffect(() => {
    const element = plantRef.current;
    if (!element || !onSelect) return;
    const listener = (event: Event) => onSelect((event as CustomEvent<{ machineId: string }>).detail.machineId);
    element.addEventListener("machine-selected", listener);
    return () => element.removeEventListener("machine-selected", listener);
  }, [status, onSelect]);

  if (status === "error") return <p className="viewer-status">The 3D engine could not load. Refresh to try again.</p>;
  if (status === "loading") return <p className="viewer-status">Loading the 3D twin…</p>;

  return (
    <a-scene
      key={targetId}
      embedded=""
      vr-mode-ui="enabled: false"
      xr-mode-ui="enabled: false"
      loading-screen="enabled: false"
      device-orientation-permission-ui="enabled: false"
      renderer="antialias: true; colorManagement: true; maxCanvasWidth: 2560; maxCanvasHeight: 2560"
      shadow="type: pcfsoft"
      background="color: #c2c6bf"
    >
      <a-entity light="type: ambient; color: #ffffff; intensity: 0.35" />
      <a-entity light="type: hemisphere; color: #ffffff; groundColor: #8b908a; intensity: 0.6" />
      <a-entity twin-stage="autoRotate: true; minScale: 0.6; maxScale: 2.2">
        {isPlant ? (
          <a-entity ref={plantRef} forgesight-plant="" />
        ) : (
          <a-entity forgesight-twin={`machine: ${targetId}; label: false`} />
        )}
      </a-entity>
      <a-circle radius="6" rotation="-90 0 0" position="0 -0.003 0" color="#a4a8a1" shadow="receive: true" />
      {isPlant ? (
        <a-entity camera="fov: 42" position={narrow ? "0 2.9 3.3" : "0 1.75 2.0"} rotation="-40 0 0" look-controls="enabled: false" wasd-controls="enabled: false" />
      ) : (
        <a-entity camera="fov: 38" position={narrow ? "0 1.05 2.35" : "0 0.86 1.85"} rotation="-15 0 0" look-controls="enabled: false" wasd-controls="enabled: false" />
      )}
    </a-scene>
  );
}
