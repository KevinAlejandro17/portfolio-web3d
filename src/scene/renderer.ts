import { WebGLRenderer, type Camera, type Scene } from "three";

export type RendererBackend = "webgl2" | "webgpu";
export type RendererPreference = "auto" | "webgl2" | "webgpu";
export type RendererFallbackReason =
  | "none"
  | "opt-in-webgl2-default"
  | "webgpu-unsupported"
  | "webgpu-no-adapter"
  | "webgpu-init-failed"
  | "webgl2-unsupported";

export interface RendererCapabilities {
  webgl2: boolean;
  webgpuApi: boolean;
  webgpuAvailable: boolean;
  preferred: RendererPreference;
  backend: RendererBackend | null;
  fallbackReason: RendererFallbackReason;
}

interface GpuDeviceLike {
  destroy?: () => void;
}

interface GpuAdapterLike {
  requestDevice?: () => Promise<GpuDeviceLike | null>;
}

interface NavigatorGpuLike {
  requestAdapter: (options?: {
    powerPreference?: "low-power" | "high-performance";
  }) => Promise<GpuAdapterLike | null>;
}

interface WebGpuRendererLike {
  isWebGPURenderer?: boolean;
  backend?: { isWebGPUBackend?: boolean };
  init: () => Promise<unknown>;
  render: (scene: Scene, camera: Camera) => unknown;
  dispose: () => void;
}

function getNavigatorGpu(): NavigatorGpuLike | null {
  if (typeof navigator === "undefined") return null;
  const gpu = (navigator as Navigator & { gpu?: NavigatorGpuLike }).gpu;
  if (!gpu || typeof gpu.requestAdapter !== "function") return null;
  return gpu;
}

/**
 * Checks whether the current browser can create a WebGL 2 context.
 * Immediately releases the temporary probe context so live context limits are respected.
 */
export function hasWebGL2(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

export function getRendererPreference(): RendererPreference {
  if (typeof window === "undefined") return "auto";
  const param = new URLSearchParams(window.location.search).get("renderer");
  if (param === "webgpu") return "webgpu";
  if (param === "webgl2") return "webgl2";
  return "auto";
}

async function probeWebGpuAdapter(timeoutMs = 1200): Promise<{
  webgpuApi: boolean;
  adapter: GpuAdapterLike | null;
}> {
  const gpu = getNavigatorGpu();
  if (!gpu) return { webgpuApi: false, adapter: null };

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const adapter = await Promise.race<GpuAdapterLike | null>([
      gpu.requestAdapter({ powerPreference: "high-performance" }),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
    return { webgpuApi: true, adapter: adapter ?? null };
  } catch {
    return { webgpuApi: true, adapter: null };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * Synchronous initial capability snapshot so WebGL 2 mounts immediately on frame 0
 * and unsupported environments render `<SceneUnavailable />` without async flicker.
 */
export function getInitialCapabilitiesSync(): RendererCapabilities {
  const webgl2 = hasWebGL2();
  const preferred = getRendererPreference();
  const webgpuApi = getNavigatorGpu() !== null;
  return {
    webgl2,
    webgpuApi,
    webgpuAvailable: false,
    preferred,
    backend: webgl2 ? "webgl2" : null,
    fallbackReason: webgl2 ? "none" : "webgl2-unsupported",
  };
}

/**
 * Safely probes WebGL 2 support and progressive WebGPU availability (`navigator.gpu` + `requestAdapter()`).
 * WebGPU is opt-in (`?renderer=webgpu`) because custom GLSL `ShaderMaterial`s and Drei helpers
 * currently target WebGL 2 by default.
 */
export async function detectRendererCapabilities(
  timeoutMs = 1200,
): Promise<RendererCapabilities> {
  const webgl2 = hasWebGL2();
  const preferred = getRendererPreference();
  const { webgpuApi, adapter } = await probeWebGpuAdapter(timeoutMs);
  const webgpuAvailable = Boolean(adapter);

  if (preferred === "webgpu") {
    if (webgpuAvailable) {
      return {
        webgl2,
        webgpuApi,
        webgpuAvailable,
        preferred,
        backend: "webgpu",
        fallbackReason: "none",
      };
    }
    if (webgl2) {
      return {
        webgl2,
        webgpuApi,
        webgpuAvailable: false,
        preferred,
        backend: "webgl2",
        fallbackReason: webgpuApi ? "webgpu-no-adapter" : "webgpu-unsupported",
      };
    }
    return {
      webgl2: false,
      webgpuApi,
      webgpuAvailable: false,
      preferred,
      backend: null,
      fallbackReason: "webgl2-unsupported",
    };
  }

  if (webgl2) {
    return {
      webgl2: true,
      webgpuApi,
      webgpuAvailable,
      preferred,
      backend: "webgl2",
      fallbackReason: webgpuAvailable ? "opt-in-webgl2-default" : "none",
    };
  }

  return {
    webgl2: false,
    webgpuApi,
    webgpuAvailable,
    preferred,
    backend: null,
    fallbackReason: "webgl2-unsupported",
  };
}

export interface PortfolioRendererResolution {
  backend: RendererBackend;
  webgpuAvailable: boolean;
  fallbackReason: RendererFallbackReason;
}

export interface PortfolioRendererOptions {
  onResolved: (resolution: PortfolioRendererResolution) => void;
  onRequireWebGL2Remount?: () => void;
}

export function createStandardWebGL2Renderer(
  canvas: HTMLCanvasElement,
): WebGLRenderer {
  return new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
}

/**
 * R3F async renderer factory used when `?renderer=webgpu` is explicitly requested.
 * Validates a real WebGPU device + `WebGPURenderer.init()` on a disposable probe canvas
 * before binding the live R3F canvas, guaranteeing a clean fallback to standard WebGL 2
 * if no adapter exists or WebGPU initialization fails.
 */
export async function createProgressiveRenderer(
  canvas: HTMLCanvasElement,
  { onResolved, onRequireWebGL2Remount }: PortfolioRendererOptions,
): Promise<WebGLRenderer | WebGpuRendererLike> {
  const webgl2 = hasWebGL2();
  const preferred = getRendererPreference();
  const { webgpuApi, adapter } = await probeWebGpuAdapter();
  const webgpuAvailable = Boolean(adapter);

  if (preferred === "webgpu" && webgpuAvailable && adapter) {
    let probeRenderer: WebGpuRendererLike | null = null;
    let liveRenderer: WebGpuRendererLike | null = null;
    let touchedLiveCanvas = false;
    try {
      if (typeof adapter.requestDevice !== "function") {
        throw new Error("WebGPU adapter.requestDevice unavailable");
      }
      const probeDevice = await adapter.requestDevice();
      if (!probeDevice) {
        throw new Error("WebGPU device request returned null");
      }
      probeDevice.destroy?.();

      const { WebGPURenderer } = await import("three/webgpu");
      const probeCanvas = document.createElement("canvas");
      probeCanvas.width = 1;
      probeCanvas.height = 1;
      probeRenderer = new WebGPURenderer({
        canvas: probeCanvas,
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      }) as unknown as WebGpuRendererLike;
      await probeRenderer.init();

      if (probeRenderer.backend?.isWebGPUBackend !== true) {
        throw new Error("WebGPURenderer fell back internally instead of WebGPU");
      }
      probeRenderer.dispose();
      probeRenderer = null;

      touchedLiveCanvas = true;
      liveRenderer = new WebGPURenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      }) as unknown as WebGpuRendererLike;
      await liveRenderer.init();

      if (liveRenderer.backend?.isWebGPUBackend !== true) {
        liveRenderer.dispose();
        throw new Error("Live WebGPURenderer did not initialize WebGPU backend");
      }

      onResolved({
        backend: "webgpu",
        webgpuAvailable: true,
        fallbackReason: "none",
      });
      return liveRenderer;
    } catch {
      try {
        probeRenderer?.dispose();
      } catch {
        // Ignore probe cleanup errors during fallback.
      }
      try {
        liveRenderer?.dispose();
      } catch {
        // Ignore live cleanup errors during fallback.
      }
      if (!webgl2) {
        throw new Error("WebGPU failed and WebGL 2 is unavailable");
      }
      onResolved({
        backend: "webgl2",
        webgpuAvailable,
        fallbackReason: "webgpu-init-failed",
      });
      if (touchedLiveCanvas) {
        onRequireWebGL2Remount?.();
      }
      return createStandardWebGL2Renderer(canvas);
    }
  }

  if (!webgl2) {
    throw new Error("WebGL 2 is unavailable");
  }

  const fallbackReason: RendererFallbackReason =
    preferred === "webgpu"
      ? webgpuApi
        ? "webgpu-no-adapter"
        : "webgpu-unsupported"
      : webgpuAvailable
        ? "opt-in-webgl2-default"
        : "none";

  onResolved({
    backend: "webgl2",
    webgpuAvailable,
    fallbackReason,
  });
  return createStandardWebGL2Renderer(canvas);
}
