import { useEffect, useRef, type RefObject } from "react";
import { useHelper } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Leva, levaStore, useControls } from "leva";
import {
  DirectionalLightHelper,
  PointLightHelper,
  SpotLightHelper,
  type Object3D,
} from "three";
import { create } from "zustand";
import { sceneLightRefs } from "./debugRefs";
import { LIGHTING_PRESETS } from "./lighting";
import { usePortfolioStore } from "./store";

interface TelemetrySnapshot {
  fps: number;
  frameMs: number;
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

const useTelemetryStore = create<TelemetrySnapshot>(() => ({
  fps: 0,
  frameMs: 0,
  calls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
}));

const LEVA_BOTANICAL_THEME = {
  colors: {
    elevation1: "#e7ebdf",
    elevation2: "#faf8f1",
    elevation3: "#f3f0e8",
    accent1: "#6a9e8d",
    accent2: "#193b36",
    accent3: "#2d5548",
    highlight1: "#465a4f",
    highlight2: "#193b36",
    highlight3: "#102a26",
    vivid1: "#b55e3d",
    folderWidgetColor: "#193b36",
    folderTextColor: "#102a26",
    toolTipBackground: "#193b36",
    toolTipText: "#fdfcf7",
  },
  radii: {
    xs: "4px",
    sm: "8px",
    lg: "12px",
  },
  sizes: {
    rootWidth: "268px",
  },
};

/**
 * R3F Canvas-side debug tools (lazy-loaded only when ?debug=1 or dev debug mode is active):
 * - Drei useHelper for directional sun, focus spotlight, and central plaza point beacon
 * - Leva controls synced to SceneEnvironment (ambient, sun, IBL, beacon, fog)
 * - Native R3F frame & WebGLRenderer.info telemetry (replacing r3f-perf under React 19)
 */
export default function DebugSceneTools() {
  const { gl } = useThree();
  const lighting = usePortfolioStore((s) => s.lighting);
  const setDebugOverrides = usePortfolioStore((s) => s.setDebugOverrides);
  const preset = LIGHTING_PRESETS[lighting];

  useHelper(
    sceneLightRefs.sun as unknown as RefObject<Object3D>,
    DirectionalLightHelper,
    3,
    "#b55e3d",
  );
  useHelper(
    sceneLightRefs.focusSpot as unknown as RefObject<Object3D>,
    SpotLightHelper,
    "#738fba",
  );
  useHelper(
    sceneLightRefs.beaconPoint as unknown as RefObject<Object3D>,
    PointLightHelper,
    0.75,
    "#d9ba71",
  );

  const [controls, setControls] = useControls(
    "Iluminación e IBL",
    () => ({
      ambient: { value: preset.ambient, min: 0, max: 1.5, step: 0.02 },
      sunIntensity: { value: preset.sun, min: 0, max: 5, step: 0.05 },
      environmentIntensity: {
        value: preset.environmentIntensity,
        min: 0,
        max: 2,
        step: 0.05,
      },
      plazaBeacon: { value: preset.plazaBeacon, min: 0, max: 50, step: 1 },
      fogNear: { value: 75, min: 20, max: 140, step: 5 },
      fogFar: { value: 190, min: 90, max: 280, step: 5 },
    }),
    { store: levaStore },
    [lighting],
  );

  useEffect(() => {
    setControls({
      ambient: preset.ambient,
      sunIntensity: preset.sun,
      environmentIntensity: preset.environmentIntensity,
      plazaBeacon: preset.plazaBeacon,
      fogNear: 75,
      fogFar: 190,
    });
  }, [lighting, preset, setControls]);

  useEffect(() => {
    setDebugOverrides({
      ambient: controls.ambient,
      sunIntensity: controls.sunIntensity,
      environmentIntensity: controls.environmentIntensity,
      plazaBeacon: controls.plazaBeacon,
      fogNear: controls.fogNear,
      fogFar: controls.fogFar,
    });
  }, [
    controls.ambient,
    controls.sunIntensity,
    controls.environmentIntensity,
    controls.plazaBeacon,
    controls.fogNear,
    controls.fogFar,
    setDebugOverrides,
  ]);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.dataset.debugTools = "active";
    canvas.dataset.debugHelpers = "3";
    return () => {
      delete canvas.dataset.debugTools;
      delete canvas.dataset.debugHelpers;
      setDebugOverrides(null);
    };
  }, [gl, setDebugOverrides]);

  const sampleRef = useRef({ frames: 0, elapsed: 0 });
  useFrame((_, delta) => {
    const bucket = sampleRef.current;
    bucket.frames += 1;
    bucket.elapsed += delta;
    if (bucket.elapsed < 0.35) return;

    const fps = Math.max(1, Math.round(bucket.frames / bucket.elapsed));
    const frameMs = (bucket.elapsed / bucket.frames) * 1000;
    useTelemetryStore.setState({
      fps,
      frameMs,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
    });
    bucket.frames = 0;
    bucket.elapsed = 0;
  });

  return null;
}

/** DOM-side lazy debug overlay: Leva inspector + native R3F FPS & renderer telemetry. */
export function DebugOverlay() {
  const telemetry = useTelemetryStore();
  const quality = usePortfolioStore((s) => s.quality);
  const setQuality = usePortfolioStore((s) => s.setQuality);
  const setDebugMode = usePortfolioStore((s) => s.setDebugMode);

  return (
    <div className="debug-panel-stack" data-debug-overlay="true">
      <aside
        className="debug-perf-panel"
        data-debug-perf="true"
        aria-label="Telemetría R3F"
      >
        <header>
          <span>TELEMETRÍA R3F</span>
          <button
            type="button"
            className="debug-close-btn"
            onClick={() => setDebugMode(false)}
          >
            Cerrar
          </button>
        </header>
        <dl>
          <div>
            <dt>FPS</dt>
            <dd data-telemetry="fps">{telemetry.fps}</dd>
          </div>
          <div>
            <dt>Frame</dt>
            <dd data-telemetry="ms">{telemetry.frameMs.toFixed(1)} ms</dd>
          </div>
          <div>
            <dt>Draw calls</dt>
            <dd data-telemetry="calls">{telemetry.calls}</dd>
          </div>
          <div>
            <dt>Triángulos</dt>
            <dd data-telemetry="triangles">{telemetry.triangles}</dd>
          </div>
          <div>
            <dt>Geometrías</dt>
            <dd data-telemetry="geometries">{telemetry.geometries}</dd>
          </div>
          <div>
            <dt>Texturas</dt>
            <dd data-telemetry="textures">{telemetry.textures}</dd>
          </div>
        </dl>
        <div className="debug-quality-row">
          <span>Calidad</span>
          <button
            type="button"
            onClick={() => setQuality(quality === "high" ? "low" : "high")}
          >
            {quality === "high" ? "Alta" : "Baja"}
          </button>
        </div>
      </aside>
      <div className="debug-leva-host" data-debug-leva="true">
        <Leva
          fill
          flat
          oneLineLabels
          collapsed={false}
          titleBar={{ title: "Debug · Atlas 3D", drag: false, filter: false }}
          theme={LEVA_BOTANICAL_THEME}
        />
      </div>
    </div>
  );
}
