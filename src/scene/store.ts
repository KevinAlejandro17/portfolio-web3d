import { create } from "zustand";
import {
  createVirtualControlState,
  type AvatarAnimation,
  type CameraMode,
  type VirtualControlState,
} from "./input";
import type { LightingPreset } from "./lighting";
import type { RendererBackend, RendererFallbackReason } from "./renderer";
import type { ZoneId } from "./world";

export type QualityLevel = "high" | "low";

export interface DebugEnvironmentOverrides {
  ambient?: number;
  sunIntensity?: number;
  environmentIntensity?: number;
  fogNear?: number;
  fogFar?: number;
  plazaBeacon?: number;
}

export function isDebugQueryEnabled(): boolean {
  return (
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("debug") === "1"
  );
}

function resetVirtualInputState(input: VirtualControlState) {
  input.moveX = 0;
  input.moveZ = 0;
  input.sprint = false;
  input.liftHeld = false;
  input.jumpQueued = false;
}

export interface PortfolioState {
  mode: CameraMode;
  lighting: LightingPreset;
  focus: ZoneId | null;
  hovered: ZoneId | null;
  nearbyZone: ZoneId | null;
  flightTarget: ZoneId | null;
  activeProp: string | null;
  avatarAnimation: AvatarAnimation;
  debugMode: boolean;
  debugPhysics: boolean;
  quality: QualityLevel;
  rendererBackend: RendererBackend;
  webgpuAvailable: boolean;
  rendererFallback: RendererFallbackReason;
  muted: boolean;
  resetVersion: number;
  debugOverrides: DebugEnvironmentOverrides | null;
  virtualInput: VirtualControlState;

  setMode: (mode: CameraMode) => void;
  setLighting: (lighting: LightingPreset) => void;
  setFocus: (focus: ZoneId | null) => void;
  setHovered: (hovered: ZoneId | null) => void;
  setNearbyZone: (zone: ZoneId | null) => void;
  setFlightTarget: (zone: ZoneId | null) => void;
  setActiveProp: (propId: string | null) => void;
  setAvatarAnimation: (animation: AvatarAnimation) => void;
  setDebugMode: (enabled: boolean) => void;
  setDebugPhysics: (enabled: boolean) => void;
  toggleDebugPhysics: () => void;
  setQuality: (quality: QualityLevel) => void;
  setRendererStatus: (status: {
    backend: RendererBackend;
    webgpuAvailable: boolean;
    fallbackReason: RendererFallbackReason;
  }) => void;
  toggleMuted: () => void;
  setMuted: (muted: boolean) => void;
  setDebugOverrides: (overrides: DebugEnvironmentOverrides | null) => void;
  enterSensorZone: (zone: ZoneId) => void;
  exitSensorZone: (zone: ZoneId) => void;
  clearSelection: () => void;
  resetWorld: () => void;
}

const initialDebug = isDebugQueryEnabled();

export const usePortfolioStore = create<PortfolioState>()((set, get) => ({
  mode: "orbit",
  lighting: "daylight",
  focus: null,
  hovered: null,
  nearbyZone: null,
  flightTarget: null,
  activeProp: null,
  avatarAnimation: "Idle",
  debugMode: initialDebug,
  debugPhysics: initialDebug,
  quality: "high",
  rendererBackend: "webgl2",
  webgpuAvailable: false,
  rendererFallback: "none",
  muted: true,
  resetVersion: 0,
  debugOverrides: null,
  virtualInput: createVirtualControlState(),

  setMode: (mode) => {
    resetVirtualInputState(get().virtualInput);
    set({
      mode,
      flightTarget: null,
      focus: null,
      nearbyZone: null,
      activeProp: null,
      avatarAnimation: "Idle",
    });
  },
  setLighting: (lighting) => set({ lighting }),
  setFocus: (focus) => set({ focus }),
  setHovered: (hovered) => set({ hovered }),
  setNearbyZone: (nearbyZone) => set({ nearbyZone }),
  setFlightTarget: (flightTarget) => set({ flightTarget }),
  setActiveProp: (activeProp) => set({ activeProp }),
  setAvatarAnimation: (avatarAnimation) => {
    if (get().avatarAnimation !== avatarAnimation) {
      set({ avatarAnimation });
    }
  },
  setDebugMode: (debugMode) =>
    set((state) => ({
      debugMode,
      debugPhysics: debugMode ? true : state.debugPhysics,
      debugOverrides: debugMode ? state.debugOverrides : null,
    })),
  setDebugPhysics: (debugPhysics) => set({ debugPhysics }),
  toggleDebugPhysics: () =>
    set((state) => ({ debugPhysics: !state.debugPhysics })),
  setQuality: (quality) => set({ quality }),
  setRendererStatus: ({ backend, webgpuAvailable, fallbackReason }) =>
    set({
      rendererBackend: backend,
      webgpuAvailable,
      rendererFallback: fallbackReason,
    }),
  toggleMuted: () => set((state) => ({ muted: !state.muted })),
  setMuted: (muted) => set({ muted }),
  setDebugOverrides: (debugOverrides) => set({ debugOverrides }),

  enterSensorZone: (zone) => {
    if (get().mode !== "third-person") return;
    set((s) => ({
      nearbyZone: zone, focus: zone,
      flightTarget: s.flightTarget === zone ? null : s.flightTarget,
    }));
  },
  exitSensorZone: (zone) => {
    const state = get();
    const nextNearby = state.nearbyZone === zone ? null : state.nearbyZone;
    const nextFocus =
      state.mode === "third-person" && state.focus === zone ? null : state.focus;
    if (nextNearby !== state.nearbyZone || nextFocus !== state.focus) {
      set({ nearbyZone: nextNearby, focus: nextFocus });
    }
  },
  clearSelection: () => {
    const state = get();
    if (state.focus !== null || state.activeProp !== null) {
      set({ focus: null, activeProp: null });
    }
  },
  resetWorld: () => {
    resetVirtualInputState(get().virtualInput);
    set((state) => ({
      focus: null,
      hovered: null,
      flightTarget: null,
      nearbyZone: null,
      activeProp: null,
      avatarAnimation: "Idle",
      resetVersion: state.resetVersion + 1,
    }));
  },
}));
