# Arquitectura del Portafolio 3D

La navegación HTML y su independencia gráfica se describen en [sprint-1-v2-implementation.md](sprint-1-v2-implementation.md) y [sprint-3-implementation.md](sprint-3-implementation.md).

La interfaz HTML y el mundo 3D tienen ciclos de vida separados. La bienvenida y las rutas de lectura (`#bienvenida`, `#lista`, `#mapa`, `#galeria`, `#sobre-mi`, `#contacto`, `#detalle/{id}`) cargan primero sin importar `PortfolioCanvas`, `PhysicsWorld`, modelos `.glb`, HDRIs ni `wasm`. Todos los activos, texturas, fuentes, audio/vídeo y decodificador Draco se sirven al 100 % desde el propio origen (cero peticiones a CDN externos).

---

## Capas y módulos

- **Capa HTML accesible (`src/ui/`, `src/content/`):**
  - `src/content/portfolio.ts`: fuente única verificada de perfil, proyecto (`Portafolio espacial`), habilidades y canales (sin clientes, métricas ni enlaces ficticios).
  - `src/ui/Welcome.tsx`, `ContentViews.tsx`, `SpatialMap.tsx`, `SiteNavigation.tsx`: vistas HTML operables sin WebGL.
  - `src/ui/SceneOverlay.tsx` y `VirtualJoystick.tsx`: HUD sobre la escena (`Cámara`, `Luz`, `Calidad`, `Sonido / Silenciar`, `Ver colliders`, recorrido guiado, palanca táctil en tercera persona).
  - `src/ui/SceneBoundary.tsx`: límite de error y fallback `<SceneUnavailable />` con enlace directo a `#lista`.

- **Estado compartido (`src/scene/store.ts`):**
  - Store `zustand` (`usePortfolioStore`) que centraliza `mode`, `lighting`, `quality`, `focus`, `hovered`, `nearbyZone`, `activeProp`, `avatarAnimation`, `debugMode`, `debugPhysics`, `muted`, `resetVersion`, `debugOverrides`, `virtualInput` y el estado del renderizador (`rendererBackend`, `webgpuAvailable`, `rendererFallback`).

- **Escena 3D y activos (`src/scene/`):**
  - `PortfolioCanvas.tsx`: inicializa capacidades gráficas vía `renderer.ts`, monta `<KeyboardControls>` + `<Canvas>`, sincroniza atributos `data-*` observables, gestiona `webglcontextlost`, carga diferida de `PhysicsWorld` y `DebugTools` (`?debug=1`), proyección de etiquetas (`ZoneLabelProjection.tsx`) y estado de carga (`useProgress`).
  - `SceneAssets.tsx` y `src/scene/models/`: componentes declarativos estilo `gltfjsx` (`AvatarModel.tsx`, `GalleryModel.tsx`, `SkillsModel.tsx`, `ContactModel.tsx`) con `useGLTF(..., "/draco/", true)`, `SkeletonUtils.clone`, `useAnimations`, canal `TEXCOORD_1` (`aoMap`) y aislamiento por `AssetBoundary`.
  - `Ground.tsx` y `ZonePavilions.tsx`: isla cartográfica con `useTexture` (`RepeatWrapping`/`MirroredRepeatWrapping` + `displacementMap`), `<Text>`, `<Text3D>`, `<Center>`, `<Svg>`, `<Image>`, `<Float>`, `<PositionalAudio>` y `useVideoTexture` con fallback PNG.
  - `PhysicsWorld.tsx` y `AvatarController.tsx`: físicas locales con `@react-three/rapier` (paso fijo `1/60`, colliders explícitos, sensores por zona, 3 orbes dinámicos con impulsos, plataforma cinemática, raycast de suelo/cámara y salto/sprint/rotación en tercera persona).
  - `DebugTools.tsx`: cargado de forma *lazy* solo con `?debug=1` (`leva`, `useHelper`, telemetría R3F sobre `gl.info` y `<Physics debug />`).

---

## Shaders GLSL personalizados (`src/scene/shaders/`)

1. **`src/scene/shaders/PlazaBeaconShader.ts`:**
   - `ShaderMaterial` translúcido (`DoubleSide`, `depthWrite: false`) montado en `PlazaBeaconAura` (`src/scene/Ground.tsx`) alrededor del jardinero central (`r = 1.62–2.78 m`) y del cristal del faro (`y = 3.04 m`).
   - Uniforms reactivos: `uTime`, `uColor` (`#d9ba71`), `uSecondaryColor` (`#6a9e8d`), `uIntensity`, `uEvening` y `uLowQuality`.
   - Combina ondas radiales suaves, cadencia cartográfica de 8 direcciones y término Fresnel por ángulo de visión sin saturación neón; congela `uTime` cuando `prefersReducedMotion()` es verdadero, simplifica el cálculo trigonométrico con `uLowQuality = 1` y libera memoria con `material.dispose()` al desmontar.

2. **`src/scene/shaders/ZoneRingShader.ts`:**
   - `ShaderMaterial` SDF de rectángulo redondeado (`9.0 × 8.0 m`) montado en cada `ZoneStage` (`src/scene/SceneAssets.tsx`) rodeando el borde exterior de los cuatro pabellones (`7.48 × 6.48 m`).
   - Uniforms reactivos: `uTime`, `uColor`, `uActive`, `uHover` y `uLowQuality`.
   - Reacciona con `MathUtils.damp` al estado `hovered` y `focus`, respeta `prefersReducedMotion()`, reduce pasadas de onda con `uLowQuality = 1` y se libera en `useEffect` con `ringMaterial.dispose()`.

---

## Detección progresiva WebGPU, fallback a WebGL 2 y límites actuales (`src/scene/renderer.ts`)

`src/scene/renderer.ts` separa la detección síncrona inicial (`getInitialCapabilitiesSync()`) de la comprobación asíncrona de capacidades (`detectRendererCapabilities()`):

1. **Comprobación WebGL 2 (`hasWebGL2()`):** crea un `<canvas>` temporal, solicita `webgl2`, libera inmediatamente el contexto con `WEBGL_lose_context` y retorna soporte booleano. Si falta WebGL 2 en modo estándar, `PortfolioCanvas` renderiza de inmediato `<SceneUnavailable />` sin montar `<Canvas>` (preservando el contrato de `SceneBoundary.tsx` y la navegación hacia `#lista`).
2. **Sondeo seguro de WebGPU (`navigator.gpu` + `requestAdapter()`):** verifica la API con un timeout acotado (`1200 ms`) y registra en `.canvas-container` los atributos observables:
   - `data-renderer-backend="webgl2" | "webgpu"`
   - `data-webgpu-available="true" | "false"`
   - `data-renderer-fallback="none" | "opt-in-webgl2-default" | "webgpu-unsupported" | "webgpu-no-adapter" | "webgpu-init-failed" | "webgl2-unsupported"`
3. **Política opt-in (`?renderer=webgpu`) y fallback automático:**
   - En navegación estándar, el portafolio arranca de forma síncrona sobre **WebGL 2** (`WebGLRenderer`), evitando latencia de sondeo y descargas innecesarias (el chunk de `three/webgpu` se importa dinámicamente solo cuando se solicita `?renderer=webgpu` y existe un adaptador real).
   - Si el usuario solicita `?renderer=webgpu`, `createProgressiveRenderer()` solicita `adapter.requestDevice()` e inicializa `WebGPURenderer` primero en un canvas de prueba `1×1`, comprobando `renderer.backend.isWebGPUBackend === true`. Si no hay API WebGPU, `requestAdapter()` devuelve `null` (habitual en Chromium headless/SwiftShader), o falla `init()`, revierte de forma limpia y silenciosa a `THREE.WebGLRenderer` (WebGL 2) estándar — evitando incluso el fallback interno `WebGLBackend` de `WebGPURenderer`, que tampoco ejecuta `ShaderMaterial` GLSL crudo. Si el canvas ya hubiera adquirido un contexto incompatible durante el fallo, `onRequireWebGL2Remount` remonta `<Canvas key="webgl2-fallback">` con un elemento limpio.
4. **Límites actuales de WebGPU con Three r180 / R3F / Shaders GLSL:**
   - `WebGPURenderer` utiliza WGSL y `NodeMaterial` (TSL), por lo que **no ejecuta `THREE.ShaderMaterial` en GLSL crudo** (`PlazaBeaconShader`, `ZoneRingShader`) ni utilidades internas de `@react-three/drei` basadas en `ShaderMaterial` WebGL (`<Sky>`, `<Stars>`, `<ContactShadows>`, Troika `<Text>`).
   - Por ello, cuando `rendererBackend === "webgpu"` llegara a activarse por opt-in, `PlazaBeaconAura` y `ZoneStage` conmutan a `meshBasicMaterial` compatible mientras WebGL 2 permanece como backend principal garantizado para el recorrido completo. La migración integral a nodos TSL (`three/tsl`) queda documentada como evolución futura.

---

## Selector de calidad gráfica (`Alta` / `Baja`)

El selector accesible **Calidad** (`<select aria-label="Calidad gráfica">`) en `SceneOverlay.tsx` (sincronizado con `usePortfolioStore` y el panel `?debug=1` de `DebugTools.tsx`) expone `data-quality="high" | "low"` en `.canvas-container` y ajusta en tiempo real:

| Aspecto | Calidad `Alta` (`high`) | Calidad `Baja` (`low`) |
| --- | --- | --- |
| Pixel ratio (`dpr`) | `[1, 1.5]` | `1` |
| Tipo de sombras (`<Canvas shadows>`) | `"percentage"` (`PCFShadowMap`) | `"basic"` (`BasicShadowMap`) |
| Resolución de mapa de sombras (`sun`) | `1024 × 1024` | `512 × 512` (con reasignación de render target) |
| Sombras de contacto (`StaticContactShadows`) | Activas (`frames={1}`, `256px`) | Desactivadas |
| Entorno IBL (`<Environment>`) | Activo (HDRI local `daylight.hdr` / `evening.hdr`) | Desactivado (compensado con `ambientLight` y `hemisphereLight`) |
| Partículas (`<Sparkles>`) | Activas (`32` partículas) | Desactivadas |
| Nubes (`AtmosphereClouds`) | `6` grupos, `segments={4}`, `limit={24}` | `3` grupos, `segments={2}`, `limit={8}` |
| Luces secundarias (`spotLight`, `rectAreaLight`) | Intensidad completa (`100%`) | Reducida (`~50%–55%`) |
| Shaders GLSL (`uLowQuality`) | `0` (doble onda + marcas angulares de brújula) | `1` (onda única simplificada) |

---

## Contacto y despliegue

El formulario consume `/api/contact`. `netlify.toml` define build (`npm run build` -> `dist`), funciones (`netlify/functions`), redirección `/api/contact -> /.netlify/functions/contact` (`200`) y cabeceras de seguridad/caché. `netlify/functions/contact.mjs` mantiene credenciales exclusivamente del servidor (`RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM`), valida método, origen, tamaño, campos e idempotencia, y confirma únicamente tras una respuesta aceptada por Resend. Sin estas variables configuradas responde `503` (`contact_not_configured`). Ver `README.md` y `docs/sprint-3-implementation.md`.
