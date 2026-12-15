# Brechas del Portafolio 3D frente al Curso «Diseño Experiencias Web 3D 2026-2»

- **Playlist de referencia:** [Diseño Experiencias Web 3D 2026-2](https://www.youtube.com/playlist?list=PLFpYgZGTe5og) (Sesiones 1 a 12; 10 videos publicados).
- **Stack actual del repositorio (`package.json`):** React `^19.2.0`, Vite `^7.1.9`, TypeScript `~5.9.3`, Three.js `^0.180.0`, `@react-three/fiber` `^9.4.0`, `@react-three/drei` `^10.7.6`, `@react-three/rapier` `^2.2.0`, Playwright `^1.64.1`.
- **Fecha de análisis:** 2026-12-11.

## Resumen ejecutivo

La base técnica del portafolio es sólida en arquitectura React + TypeScript + R3F, accesibilidad HTML paralela (`#lista`, rutas hash), control orbital acotado (`CameraControls.tsx`), carga diferida con `Suspense` (`PortfolioCanvas.tsx`) y un primer nivel de físicas con Rapier (`PhysicsWorld.tsx`, `AvatarController.tsx`).

Sin embargo, al contrastar el repositorio contra las **10 clases de la playlist**, existen brechas importantes respecto a las prácticas, técnicas, herramientas y librerías evaluables en el curso, especialmente en:

1. **Sesión 6 (HTML 3D, Texto 2D SDF, Texto 3D, `<Float>`, `<Loader>`/`useProgress` y Multimedia 3D):** casi todo está pendiente, y el archivo `src/scene/InteractiveDestination.tsx` (que usa `<Html>`) junto con `src/scene/useInteraction.ts` quedaron como código muerto sin importar.
2. **Sesiones 10 y 12 (Blender real, Topología en quads, Pintura 3D, Doble UV y Baking en Cycles):** los 4 activos GLB actuales (`avatar.glb`, `gallery.glb`, `skills.glb`, `contact.glb`) provienen de primitivas procedurales generadas por `scripts/export-assets.py`, sin modelado en quads, pintura 3D, doble canal UV ni baking de iluminación/materiales en Cycles, y sin compresión Draco.
3. **Sesiones 5 y 8–9 (Animaciones esqueléticas y Mecánicas de navegación):** el avatar no tiene esqueleto ni animaciones (`useAnimations`), y la tercera persona actual usa cámara fija al norte sin rotación relativa a cámara, salto, sprint, evitación de colisión de cámara ni joystick táctil (`ecctrl`).
4. **Sesiones 3, 4 y 7 (PBR completo, Iluminación/Staging IBL y Físicas interactivas):** faltan mapas PBR reales en el escenario (`Ground.tsx`), `<Environment>` / `<Sky>` / `<Stars>` / `spotLight` / `useHelper`, sensores de colisión (`sensor` + `onIntersectionEnter`) e interacciones físicas dinámicas.

---

## Tabla resumen por sesión (S1 a S12)

| Sesión | Temas vistos en clase | Estado actual | Brecha principal / Archivos relacionados |
| --- | --- | --- | --- |
| **S1** | Fundamentos Web 3D, Escena, Cámara, Renderizador, WebGPU/TSL, arquitectura modular y ecosistema R3F | **Cubierto** | Fase 2 integró `zustand` (`src/scene/store.ts`) y `leva` lazy (`src/scene/DebugTools.tsx`). Fase 3 añadió detección y fallback progresivo WebGPU -> WebGL 2 (`src/scene/renderer.ts`), shaders GLSL propios (`src/scene/shaders/`) y selector de calidad `Alta`/`Baja`. (Opcionales fuera de brecha mínima: nodos TSL nativos, `@react-three/postprocessing`, `@react-spring/three`). Ver `src/scene/PortfolioCanvas.tsx`, `docs/architecture.md`. |
| **S2** | Geometrías, Materiales básicos, Modelos GLB, `gltfjsx`, Controles de cámara | **Cubierto** | Fase 2 reemplazó los `<primitive>` GLB por componentes TSX declarativos estilo `gltfjsx` en `src/scene/models/` (`AvatarModel.tsx`, `GalleryModel.tsx`, `SkillsModel.tsx`, `ContactModel.tsx`), manteniendo `OrbitControls` con vuelo orbital y cámara en tercera persona. (`CameraControls` de Drei / `ScrollControls` opcionales). |
| **S3** | Matcaps, Texturas y Materiales PBR (`useTexture`, `RepeatWrapping`, `displacementMap`, `DoubleSide`, 512px–1K) | **Cubierto** | Fase 1.2 actualizó `Stone_PBR`, `copper-matcap.png` y `baked-lightmap.png` a `512×512`–`1024×1024`. Fase 2 aplicó `useTexture` en `src/scene/Ground.tsx` con clones `RepeatWrapping`/`MirroredRepeatWrapping` + `repeat.set(...)` en isla, plaza, adoquines y rocas, `displacementMap` en rocas y bordes periféricos, y `THREE.DoubleSide` en arcos/anillos y banderines. Fase 3 añadió `ShaderMaterial` GLSL propio en `PlazaBeaconShader.ts` y `ZoneRingShader.ts`. |
| **S4** | Iluminación (`spotLight`, `rectAreaLight`), Sombras (`ContactShadows`, `BakeShadows`), `useHelper`, `<Environment>`, `<Sky>`, `<Stars>` | **Cubierto** | Fase 1.4 integró `<Environment>` local (`public/assets/env/`), `<Sky>`, `<Stars>`, `spotLight` y `rectAreaLight`. Fase 2 añadió `<ContactShadows frames={1} resolution={256} />` en `StaticContactShadows` (evaluando y descartando `<BakeShadows />`) y `useHelper` lazy en `src/scene/DebugTools.tsx`. Fase 3 conectó estas luces, sombras (`percentage` vs `basic`), `Environment`, nubes y `Sparkles` al selector `Calidad` (`Alta` / `Baja`). |
| **S5** | Eventos de Mouse (`onPointerMissed`, `onDoubleClick`, `onContextMenu`), Teclado (`KeyboardControls`) y Animaciones (`useAnimations`, `zustand`) | **Cubierto** | Fase 1.3 incorporó `avatar.glb` riggeado (`useAnimations`). Fase 2 centralizó el estado en `src/scene/store.ts` (`zustand`), migró teclado a `<KeyboardControls>`/`useKeyboardControls` (`PortfolioCanvas.tsx`, `AvatarController.tsx`) respetando foco exclusivo en `<canvas>`, y añadió `onPointerMissed`, `onDoubleClick` y `onContextMenu`. |
| **S6** | HTML 3D (`<Html>`), Texto 2D (`<Text>`), Texto 3D (`<Text3D>` + `<Center>`), `<Svg>`, `<Image>`, `<Float>`, `<Cloud>`, `<Loader>`/`useProgress`, Multimedia 3D | **Cubierto** | Fase 1.1 integró `<Html>`, `<Text>`, `<Text3D>`, `<Svg>`, `<Image>`, `<Float>`, `<Clouds>` y `useProgress`. Fase 2 completó Multimedia 3D 100 % local: `<PositionalAudio>` (`public/assets/media/plaza-chime.wav`) con botón `Sonido / Silenciar` y `useVideoTexture` (`public/assets/media/portfolio-demo.webm`) con fallback automático a `project-preview.png` en `02 · Proyectos`. |
| **S7** | Físicas con `@react-three/rapier` (`RigidBody`, colliders, `sensor`, `onCollisionEnter`/`onIntersectionEnter`, fuerzas/impulsos, `debug`) | **Cubierto** | Fase 1.3 añadió sensores `sensor` por zona (`onIntersectionEnter`/`onIntersectionExit`), 3 objetos dinámicos en la plaza con `applyImpulse`/`applyTorqueImpulse`, plataforma cinemática (`kinematicPosition`) y toggle `<Physics debug />` en `src/scene/PhysicsWorld.tsx`. |
| **S8–9** | Mecánicas de navegación (`ecctrl`, `CameraControls`, salto, sprint, joystick) e Intro a Blender (exportación GLB con Draco, `r3f-perf`, `leva`) | **Cubierto** | Fase 1.3 implementó en `src/scene/AvatarController.tsx` y `src/ui/VirtualJoystick.tsx` rotación orbital en tercera persona, movimiento relativo al yaw, salto (`Space`), sprint (`Shift`), evitación de cámara y joystick táctil (sin `ecctrl` por `peerDependencies`). Fase 2 añadió `leva` lazy bajo `?debug=1` y un monitor nativo R3F (`gl.info` + `useFrame`: FPS, ms/frame, draw calls, triángulos, geometrías, texturas) en `src/scene/DebugTools.tsx` sustituyendo a `r3f-perf` (incompatible por conflicto irrecuperable con React 19 / `@react-three/drei@9`). |
| **S10** | Modelado 3D en quads, Modificadores, Texturas PBR, Pintura 3D (`Texture Paint`), Normales (`Face Orientation`) | **Parcial** | Fase 1.2 ejecutada y validada mediante Node/glTF-Transform (`scripts/build-assets.mjs`): 4 modelos construidos en quads, normales verificadas y mapas PBR `512px`–`1K`. El flujo equivalente en Blender (`Mirror`, `Bevel`, `Subsurf`, `Delete Loose`, `Merge by Distance`, `Face Orientation`) quedó listo en `scripts/export-assets.py` y `docs/blender-workflow.md` (sin Blender instalado en el equipo actual). |
| **S12** | UV Wrapping (doble mapa UV sin solapamientos), Topología/Retopología (`Remesh` Voxel/`Quadriflow`) y Baking en Cycles | **Parcial** | Fase 1.2 ejecutada localmente mediante `scripts/build-assets.mjs`: doble canal UV (`TEXCOORD_0` + `TEXCOORD_1` sin solapamientos) y atlas `baked-lightmap.png` (`1024×1024`) conectado por `occlusionTexture` (`texCoord: 1`) en R3F. El flujo equivalente de horneado en Cycles (`--no-materials` opcional) quedó documentado en `scripts/export-assets.py` y `docs/blender-workflow.md`. |

---

## Hallazgos detallados por categoría

### 1. HTML 3D, Texto 2D (SDF), Texto 3D, Carga y Multimedia 3D *(Sesión 6 y Sesión 1)*

- **Código muerto con `<Html>` de Drei:** `src/scene/InteractiveDestination.tsx` (que implementa `<Html>` de `@react-three/drei` con tarjeta flotante al hacer hover) y `src/scene/useInteraction.ts` no están importados en ningún módulo de `src/`. En su lugar, `src/scene/PortfolioCanvas.tsx` y `src/scene/ZoneLabelProjection.tsx` proyectan enlaces HTML manualmente fuera del `<Canvas>` mediante `vector.project(camera)`. Faltan elementos `<Html>` integrados realmente en el espacio 3D (`transform`, `distanceFactor`, `occlude`).
- **Ausencia de `<Text>` (2D SDF):** no existe señalización tipográfica nítida en la escena mediante `<Text>` de Drei con fuentes `.ttf`/`.woff` locales en `public/`.
- **Ausencia de `<Text3D>` + `<Center>`:** los letreros actuales (`KA` en el avatar y `PORTFOLIO` en la galería) se generan como malla fija dentro de `scripts/export-assets.py` en lugar de usar `<Text3D>` con fuente `typeface.json` (`bevelEnabled`, `bevelThickness`, `height`) centrada con `<Center>`.
- **Ausencia de `<Svg>` e `<Image>` de Drei:** útiles para mostrar íconos vectoriales o previsualizaciones/capturas reales de los proyectos sobre los stands de `gallery` dentro del mundo 3D.
- **Ausencia de `<Float>` y `<Cloud>` de Drei:** la flotación del avatar/escultura se calcula manualmente con `Math.sin` en `src/scene/SceneAssets.tsx`, y las nubes en `src/scene/SceneEnvironment.tsx` son grupos manuales de `IcosahedronGeometry` en vez de usar `<Cloud>`/`<Clouds>`.
- **Falta pantalla de progreso real (`<Loader>` / `useProgress`):** `src/App.tsx` muestra un fallback estático (`Preparando tu espacio…`) y `src/scene/PortfolioCanvas.tsx` muestra solo texto `Cargando detalles del mundo…` sin porcentaje ni barra de progreso real de activos.
- **Falta Multimedia 3D (temario del proyecto desde Sesión 1):** no hay `<PositionalAudio>` (sonido ambiental o feedback espacial con botón de silencio) ni `useVideoTexture` (para reproducir demos en las pantallas de la galería 3D).

### 2. Blender real: Modelado en Quads, Topología, Pintura 3D, UVs, Baking y Draco *(Sesiones 2, 8–9, 10 y 12)*

- **Modelado procedural por script vs. flujo real en Blender (`scripts/export-assets.py`):** los 4 GLB (`avatar.glb`, `gallery.glb`, `skills.glb`, `contact.glb`) se construyen programáticamente con cubos, esferas y un torus. Falta modelado trabajado en Blender con topología limpia en **quads**, uso de modificadores (`Mirror`, `Subdivision Surface`, `Array`, `Boolean`), revisión de normales (`Overlays > Face Orientation`) y limpieza de malla (`Delete Loose`, `Merge by Distance`).
- **Pintura 3D (`Texture Paint`) ausente:** no hay texturas pintadas a mano sobre mapas UV en `Texture Paint` ni limpieza de texturas sobre modelos importados.
- **Sin Retopología / UV Wrapping / Baking en Cycles *(Sesión 12)*:**
  - Falta flujo de retopología (`Remesh` `Voxel` / `Quadriflow` para llevar mallas densas o esculpidas a quads optimizados).
  - Falta estrategia de **doble mapa UV** (`UV Maps` con canal `Bake` activo sin solapamientos usando `Smart UV Project` / `Lightmap Pack`, evitando `Cube Projection`).
  - Falta el horneado en **Cycles** (nodos `Image Texture` sin conectar y seleccionados en cada material, pruebas a `256` samples, horneado final a `2048×2048` o `4096×4096`, guardado externo en PNG y exportación del GLB sin materiales para aplicarlo como textura única en R3F).
- **Sin compresión Draco en GLB *(Sesión 8–9)*:** `scripts/export-assets.py` exporta sin compresión, `public/assets/manifest.json` registra `"compression": "none"` en los 4 activos, y `src/scene/SceneAssets.tsx` pasa `useGLTF(asset.url, false, true)` deshabilitando Draco explícitamente.
- **No se usa `gltfjsx` (`gltf.pmnd.rs`) *(Sesiones 2, 4 y 6)*:** `src/scene/SceneAssets.tsx` monta cada modelo con `<primitive object={instance} />` en bloque, lo que impide controlar o animar sub-mallas concretas de forma declarativa en JSX (salvo recorriendo nodos manualmente en `MatcapModel`).

### 3. Texturas PBR completas y Materiales en R3F *(Sesiones 2, 3 y 4)*

- **Escenario sin mapas PBR (`src/scene/Ground.tsx`):** el suelo de la isla, caminos (`Walkways`), plaza, portal (`Gate`), árboles y rocas usan únicamente colores sólidos (`<meshStandardMaterial color="..." />`), sin texturas cargadas con `useTexture`.
- **Mapas PBR procedurales mínimos (`scripts/export-assets.py`):** `Stone_PBR` utiliza texturas generadas por seno/coseno de solo **`64×64` px**, muy por debajo de la recomendación de clase (`512×512` o `1024×1024` / `1K` desde Poly Haven o pintadas en Blender).
- **Técnicas PBR faltantes en R3F:**
  - `displacementMap` y `displacementScale` sobre geometrías con subdivisión adecuada (e.g., terreno o rocas).
  - Tiling de texturas con `wrapS` / `wrapT` (`THREE.RepeatWrapping` o `THREE.MirroredRepeatWrapping`) y `repeat.set(x, y)`.
  - `useMatcapTexture` de Drei (catálogo de matcaps) o `side={THREE.DoubleSide}` en superficies abiertas visibles por ambas caras.
  - Variedad de materiales de clase (`meshPhysicalMaterial`, `meshToonMaterial`) donde aporte identidad visual.

### 4. Animaciones Esqueléticas y Mecánicas de Navegación *(Sesiones 5 y 8–9)*

- **Avatar estático sin esqueleto ni `useAnimations`:** `scripts/export-assets.py` valida explícitamente `assert not doc.get('skins') and not doc.get('animations')`. En `src/scene/AvatarController.tsx`, el avatar solo rebota verticalmente con `Math.abs(Math.sin(...))`. Falta un personaje riggeado (p. ej. con **Mixamo** o Blender en A-pose/T-pose) con clips (`Idle`, `Walk`, `Run`, `Jump`) controlados mediante `useAnimations` y transiciones `reset().fadeIn(0.5).play()` / `fadeOut(0.5)`.
- **Tercera persona limitada respecto a `ecctrl` *(Sesión 8–9)*:** en `src/scene/AvatarController.tsx`, la cámara en modo `third-person` solo sigue al avatar desde el sur mirando fijo al norte (`[p.x, p.y + 3, p.z + 5]`), lo que genera cuatro brechas frente a lo visto en clase:
  1. No hay movimiento relativo a la cámara ni rotación orbital en tercera persona.
  2. No hay **salto** (`Space`) ni **sprint** (`Shift`).
  3. No hay detección de colisión de cámara contra obstáculos.
  4. No hay **joystick táctil en móvil** en modo tercera persona (actualmente solo remite a los enlaces HTML).
- **Entrada de teclado manual (`src/scene/input.ts`) vs. `<KeyboardControls>` / `useKeyboardControls`:** los eventos `keydown`/`keyup` se gestionan con listeners DOM manuales en lugar de `<KeyboardControls>` de Drei.
- **`CameraControls` de Drei ausente:** `src/scene/CameraControls.tsx` implementa vuelos esféricos manuales sobre `OrbitControls` y no utiliza `<CameraControls>` de Drei ni seguimiento de objetivo combinado con `ecctrl`.

### 5. Físicas Avanzadas con `@react-three/rapier` *(Sesión 7)*

Lo ya implementado en `src/scene/PhysicsWorld.tsx`, `src/scene/physics.ts` y `src/scene/AvatarController.tsx` cubre el mundo físico con gravedad `-9.81`, `timeStep={1 / 60}`, suelo y obstáculos fijos (`CuboidCollider`, `CylinderCollider`) y un avatar con `CapsuleCollider` + `ccd`. Hace falta:

- **Sensores (`sensor`) y eventos de intersección/colisión (`onIntersectionEnter`, `onCollisionEnter`, `onCollisionExit`):** al caminar con el avatar hasta un stand, solo rebota contra su collider sólido sin activar ninguna acción ni foco de zona. Con colliders `sensor` y `name` en los `RigidBody` se puede detectar la llegada del avatar (`other.rigidBodyObject.name`) y abrir la parada o mostrar su CTA automáticamente.
- **Cuerpos dinámicos e impulsos/fuerzas:** no hay objetos físicos interactivos en la plaza o zonas que respondan a `applyImpulse`, `addForce` o `applyTorqueImpulse` al hacer clic o chocar con el avatar.
- **Cuerpos cinemáticos, propiedades físicas diferenciadas y joints:** no se usan `kinematicPosition` / `kinematicVelocity` (p. ej. plataformas móviles), `gravityScale` personalizado ni `joints`.
- **Modo `debug` conmutable en `<Physics debug={...}>`:** indispensable para visualizar colliders, sensores y estados activo/dormido durante la sustentación.

### 6. Iluminación, Sombras, Helpers y Puesta en Escena *(Sesión 4)*

`src/scene/SceneEnvironment.tsx` y `src/scene/lighting.ts` ya incluyen `ambientLight`, `hemisphereLight`, `directionalLight` (con `shadow-mapSize`, frustum ortográfico y `shadow-normalBias`), `pointLight`, `fog`, `<Sparkles>` y los presets `daylight` y `evening`. Faltan:

- **`<Environment>` (IBL / HDRI `.hdr`/`.exr` o `preset` con `ground`):** sin mapa de entorno, las superficies metálicas y PBR carecen de iluminación ambiental realista y reflejos.
- **`<Sky>` y `<Stars>` de Drei:** `<SkyDome>` actual es una esfera con gradiente de vértices; además falta `<Stars>` en el preset `evening` (noche/atardecer).
- **Otros tipos de luz vistos en clase:** `spotLight` (con `angle`, `penumbra`, `power`, `distance` y `target` para destacar stands) y `rectAreaLight` (para iluminar pantallas de galería o paneles).
- **`useHelper` de Drei:** sin helpers visuales (`DirectionalLightHelper`, `PointLightHelper`, `SpotLightHelper`, `RectAreaLightHelper`) ni siquiera en modo debug.
- **Sombras de Drei:** faltan `<ContactShadows />` (suaviza el apoyo sobre pedestales y suelo) y `<BakeShadows />` (para optimizar sombras estáticas cuando no cambian).

### 7. Eventos de Mouse, Librerías del Ecosistema, Shaders/WebGPU y Despliegue *(Sesiones 1, 3, 5, 8–9 y 12)*

- **Eventos de puntero faltantes *(Sesión 5)*:** ya existen `onClick` (con `stopPropagation`), `onPointerOver` y `onPointerOut`, pero faltan `onPointerMissed` (para cerrar la parada enfocada al hacer clic en el vacío), `onDoubleClick` o `onContextMenu`.
- **Librerías del ecosistema ausentes en `package.json`:**
  - `zustand` *(recomendada explícitamente en S1, S5 y S8–9)*: hoy el estado (`mode`, `lighting`, `focus`, `resetVersion`) vive en `src/App.tsx` y se propaga por props; con un store Zustand se unifica estado de UI, animaciones del avatar, audio y debug.
  - `ecctrl` *(S1, S8–9)*: controlador de tercera persona sobre Rapier con cámara, salto, sprint y joystick móvil.
  - `leva` *(S1, S8–9)* y `r3f-perf` *(S8–9)*: controles de parámetros en vivo y monitor de rendimiento FPS dentro del `<Canvas>`.
  - `@react-three/postprocessing` *(S1)*: efectos de postprocesado (p. ej. bloom sutil en el faro central o marcadores de zona).
  - `@react-spring/three`, `framer-motion-3d` o `@use-gesture/react` *(S1, S5)*: animaciones físicas y gestuales.
- **Shaders personalizados (GLSL / TSL) y compatibilidad WebGPU *(S1, S3, S8–9, S12)*:** `src/scene/PortfolioCanvas.tsx` solo comprueba `webgl2` y no incluye ningún shader GLSL/TSL propio (tema de cierre de curso para Sprint 4) ni detección/fallback desde `WebGPURenderer` a WebGL 2.
- **Despliegue de la app React, contacto real y selector de calidad *(S1, S3, README.md)*:** actualmente solo están desplegados los wireframes en Netlify; falta desplegar la aplicación React 3D completa (Vercel/Netlify), configurar las variables del servidor para contacto real (`RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM` en `netlify/functions/contact.mjs`) y ofrecer un selector de calidad gráfica (`Alta` / `Baja`, inspirado en el portafolio de Bruno Simon visto en Sesión 1).

---

## Pasos faltantes (Roadmap accionable)

### Fase 1 — Prioridad alta (evaluación directa de las clases)

#### 1.1 Completar Sesión 6 (HTML 3D, Textos y Carga) y limpiar código muerto
- [x] **Decidir e integrar `src/scene/InteractiveDestination.tsx` y `src/scene/useInteraction.ts`:** conectar `<Html>` de Drei de forma activa en los stands/zonas (con `distanceFactor`, `center`, y opción de `occlude` o tarjetas contextuales) o unificarlo limpiamente con `src/scene/ZoneLabelProjection.tsx` para eliminar código muerto.
  - *Verificación:* al interactuar o acercarse a una zona, el elemento `<Html>` se renderiza en espacio 3D sin superponerse ni bloquear enlaces HTML; no quedan archivos sin usar en `src/scene/`.
- [x] **Agregar `<Text>` (2D SDF) y `<Text3D>` + `<Center>`:** añadir una fuente `.ttf`/`.woff` y un archivo `typeface.json` en `public/fonts/`; reemplazar o complementar los títulos planos/horneados (`PORTFOLIO`, nombres de stands o plaza) con `<Text>` SDF y `<Text3D>` con bisel.
  - *Verificación:* el texto 2D SDF permanece nítido al hacer zoom y `<Text3D>` se centra correctamente con `<Center>` sin errores de carga en consola.
- [x] **Agregar `<Svg>` / `<Image>`, `<Float>` y `<Cloud>` de Drei:** mostrar previsualizaciones `<Image>` (o `<Svg>`) de proyectos en los stands de `gallery`, envolver los marcadores flotantes con `<Float>` y evaluar `<Cloud>` para la atmósfera.
  - *Verificación:* las imágenes/SVG cargan dentro de la escena 3D y los elementos flotan respetando `prefers-reduced-motion`.
- [x] **Implementar progreso real de carga (`<Loader>` o `useProgress`):** mostrar barra/porcentaje real mientras descargan los GLB, texturas y WASM en `src/scene/PortfolioCanvas.tsx` / `src/App.tsx`.
  - *Verificación:* durante la carga inicial (observable con throttling de red en DevTools o Playwright), el indicador muestra avance real hasta llegar al 100 %.

#### 1.2 Blender real: Modelado en Quads, Pintura 3D, UVs, Baking en Cycles y Draco (Sesiones 8–12)
- [x] **Modelar/refinar los activos en Blender con topología en quads:** modelos construidos con topología en quads, biseles limpios, normales verificadas y sub-mallas semánticas mediante el pipeline reproducible Node/glTF-Transform (`scripts/build-assets.mjs`, `npm run assets:build`) debido a ausencia de Blender en este entorno, dejando el flujo equivalente de Blender actualizado en `scripts/export-assets.py` y `docs/blender-workflow.md`.
  - *Verificación:* `npm run assets:validate` verifica conteo de quads/triángulos, límites espaciales y 0 errores/0 advertencias en Khronos `gltf-validator`.
- [x] **Aplicar Pintura 3D (`Texture Paint`) o mapas PBR `512px`–`1K`:** sustituidas las texturas procedurales de `64×64` por mapas PBR de `512×512` (`stone-color`, `stone-normal`, `stone-roughness`, `stone-metallic`, `stone-occlusion`, `stone-displacement`, `copper-matcap`) y `1024×1024` (`baked-lightmap`).
  - *Verificación:* `public/assets/manifest.json`, `public/assets/textures/` y `npm run assets:validate` registran dimensiones potencia de 2 (`512px`–`1024px`).
- [x] **Ejecutar flujo de Doble UV + Baking en Cycles (Sesión 12):**
  1. Canal primario `TEXCOORD_0` limpio para mapeo PBR de superficie.
  2. Segundo canal `TEXCOORD_1` sin solapamientos (`Bake`) en las mallas principales, conectado a `occlusionTexture` (`texCoord: 1`) y aplicado en R3F (`aoMap` con `baked-lightmap.png` `1024×1024`).
  3. Flujo equivalente en Cycles (`256` -> `2048×2048`) implementado y documentado en `scripts/export-assets.py` y `docs/blender-workflow.md`.
  - *Verificación:* `npm run assets:validate` confirma `TEXCOORD_0` y `TEXCOORD_1`, y la inspección visual en `work/scene-desktop.png` muestra sombreado integrado sin manchas negras ni solapamientos.
- [x] **Habilitar compresión Draco y/o generar JSX con `gltfjsx`:** GLB exportados con `KHR_draco_mesh_compression`, decodificador Draco copiado localmente en `public/draco/` (cero CDN externos) y habilitado `useGLTF(url, '/draco/', true)` en `src/scene/SceneAssets.tsx`.
  - *Verificación:* `npm run assets:validate` pasa con `0` errores, los `.glb` reducen su peso frente a la versión sin comprimir y `tests/assets.spec.ts` confirma carga local desde `http://127.0.0.1:4173` sin peticiones externas.

#### 1.3 Avatar Riggeado (`useAnimations`), Navegación Avanzada (`ecctrl`) y Sensores Rapier (Sesiones 5, 7 y 8–9)
- [x] **Incorporar personaje riggeado + `useAnimations`:** `avatar.glb` enriquecido con esqueleto glTF real (`skin`, `JOINTS_0`, `WEIGHTS_0`, `inverseBindMatrices`, 12 articulaciones) y 4 clips (`Idle`, `Walk`, `Run`, `Jump`) comprimidos con Draco en `scripts/build-assets.mjs` (y reflejado en `scripts/export-assets.py` y `scripts/validate-assets.mjs`); clonado con `SkeletonUtils.clone` y transiciones suaves `fadeIn(0.35)` / `fadeOut(0.35)` vía `useAnimations` en `src/scene/SceneAssets.tsx` (estatua `Idle` y `VisitorModel`), respetando `prefers-reduced-motion` y exponiendo `data-avatar-animation`.
  - *Verificación:* `npm run assets:validate` (`0` errores / `0` advertencias Khronos), `tests/physics.spec.ts` verifica esqueleto + 4 clips tras decodificación Draco y `tests/interactivity.spec.ts` verifica transiciones `Idle` -> `Walk` -> `Run` -> `Jump`.
- [x] **Actualizar tercera persona con `ecctrl` (o capacidades equivalentes):** evaluado `ecctrl@2.0.2` (incompatibilidad de `peerDependencies` con `three@0.180.0` / `leva` y colisión con foco en `<canvas>` y desplazamiento inicial `z + 5`), e implementadas directamente en `src/scene/AvatarController.tsx` y `src/ui/VirtualJoystick.tsx`: rotación orbital en tercera persona (arrastre, rueda y `Q`/`E`), movimiento relativo al yaw de cámara, salto (`Space` con raycast de suelo), sprint (`Shift`), evitación de colisión de cámara por raycast Rapier y joystick virtual táctil con botones `Saltar`/`Correr`.
  - *Verificación:* `tests/physics.spec.ts` y `tests/interactivity.spec.ts` verifican movimiento relativo al yaw, salto, sprint, rotación de cámara y control móvil táctil en `390×844` sin desbordamiento horizontal.
- [x] **Añadir sensores (`sensor`) y eventos de colisión/intersección en Rapier:** en `src/scene/PhysicsWorld.tsx`, añadidos `<CuboidCollider sensor>` en las 4 zonas (`about`, `projects`, `skills`, `contact`) escuchando `onIntersectionEnter` / `onIntersectionExit` (`other.rigidBodyObject?.name === "visitor-avatar"`) con banner/enfoque directo no bloqueante en `src/ui/SceneOverlay.tsx`.
  - *Verificación:* `tests/physics.spec.ts` y `tests/interactivity.spec.ts` verifican la entrada al pabellón `Proyectos` en tercera persona, la activación de `[data-sensor-zone="projects"]` con CTA directo `#galeria`, movimiento libre sin bloqueo y salida limpia del sensor.
- [x] **Añadir al menos una interacción física dinámica:** añadidas 3 esferas/poliedros cartográficos dinámicos en la plaza (`applyImpulse` y `applyTorqueImpulse` al hacer clic o chocar con el avatar), plataforma cinemática `kinematicPosition` (`setNextKinematicTranslation` / `setNextKinematicRotation`) y botón accesible `"Ver colliders"` (`?debug=1`) para conmutar `<Physics debug />`.
  - *Verificación:* `tests/interactivity.spec.ts` verifica impulso y desplazamiento observable de las esferas en la plaza, movimiento de la plataforma cinemática y activación de `<Physics debug />` sin errores en consola.

#### 1.4 Iluminación IBL (`<Environment>`), `<Sky>`, `<Stars>`, `spotLight` y `rectAreaLight` (Sesión 4)
- [x] **Agregar `<Environment>` (HDRI local 100 % sin CDN):** generados con `scripts/build-env.mjs` (`npm run env:build`) dos mapas equirectangulares RGBE `256×128` (`FORMAT=32-bit_rle_rgbe`) locales en `public/assets/env/daylight.hdr` y `public/assets/env/evening.hdr`, integrados en `src/scene/SceneEnvironment.tsx` mediante `<Environment files={ENV_HDR_URLS[preset]} environmentIntensity={...} />` envuelto en `<Suspense>` y error boundary local.
  - *Verificación:* `npm run assets:validate` verifica cabeceras `#?RADIANCE` y decodificación sin errores; `tests/assets.spec.ts` y `tests/visual.spec.ts` confirman carga exclusiva desde `http://127.0.0.1:4173` (0 peticiones a CDN) e inspección visual en `work/scene-desktop.png` y `work/scene-evening.png` confirma reflejos IBL en faro, astrolabio, orbes y pantallas.
- [x] **Añadir `<Sky>`, `<Stars>` para `evening`, `spotLight` sobre zonas y `rectAreaLight` en galería:** integrado `<Sky>` en `daylight` armonizado con `SkyDome`, cielo crepuscular oscuro (`#08141c`–`#162933`) + `<Stars>` (respetando `prefersReducedMotion()`) en `evening`, `spotLight` por pabellón en `evening` y `FocusSpotLight` dinámico conectado a `focus` desde `src/scene/PortfolioCanvas.tsx`, más `<rectAreaLight>` con `RectAreaLightUniformsLib.init()` frente a las pantallas grandes de `02 · Proyectos`.
  - *Verificación:* `tests/visual.spec.ts` cambia el selector `Luz` a `Atardecer` (`data-lighting-preset="evening"`), verifica 0 errores y origen único; la inspección de `work/scene-evening.png` y `work/scene-evening-focus.png` confirma estrellas nítidas, focos dramáticos sobre pabellones/parada enfocada y baño luminoso sobre pantallas y pedestales.

---

### Fase 2 — Prioridad media (arquitectura recomendada y pulido)

- [x] **Centralizar estado 3D con `zustand`:** `src/scene/store.ts` (`usePortfolioStore`) centraliza `mode`, `lighting`, `focus`, `hovered`, `nearbyZone`, `activeProp`, `avatarAnimation`, `debugMode`, `debugPhysics`, `quality`, `muted` (`true` por defecto), `resetVersion`, `debugOverrides` y `virtualInput`, consumido en `src/App.tsx`, `PortfolioCanvas.tsx`, `SceneOverlay.tsx`, `AvatarController.tsx`, `PhysicsWorld.tsx`, `SceneEnvironment.tsx`, `SceneAssets.tsx`, `ZonePavilions.tsx`, `Ground.tsx`, `CameraControls.tsx` y `VirtualJoystick.tsx`.
- [x] **Migrar teclado a `<KeyboardControls>` / `useKeyboardControls` de Drei:** `<Canvas>` queda envuelto en `<KeyboardControls map={KEYBOARD_CONTROLS_MAP}>` (`src/scene/input.ts`, `PortfolioCanvas.tsx`) e integrado con `useKeyboardControls` en `src/scene/AvatarController.tsx`, manteniendo captura exclusiva cuando `<canvas>` tiene foco (`document.activeElement === gl.domElement && !document.hidden`) y limpieza de teclas obsoletas en blur/cambio de modo/cambio de pestaña.
- [x] **Aplicar texturas PBR con `useTexture` + tiling en `src/scene/Ground.tsx`:** `useStoneGroundMaps` carga `stone-color.png`, `stone-normal.png`, `stone-roughness.png`, `stone-occlusion.png` y `stone-displacement.png` dentro de `<Suspense>` + `TextureErrorBoundary`, clonando con `RepeatWrapping` / `MirroredRepeatWrapping` y `repeat.set(...)` en superficie de isla, plaza, estrado, adoquines, bordes y rocas, con `displacementMap` en rocas/bordes periféricos y `side={THREE.DoubleSide}` en anillos, arcos de brújula y banderines.
- [x] **Añadir eventos de puntero complementarios:** implementado `onPointerMissed` en `<Canvas>` (limpia `focus` y `activeProp`), `onDoubleClick` en `ZoneStage` (`src/scene/SceneAssets.tsx`, navega a `ZONE_DESTINATIONS[zone.id]`) y `onContextMenu` controlado en stands y plaza central (previene menú nativo del navegador para enfocar zona o limpiar/restablecer vista).
- [x] **Agregar `<ContactShadows />` y evaluar `<BakeShadows />`:** integrado `StaticContactShadows` (`<ContactShadows frames={1} resolution={256} ... />` memoizado y con `skipRaycast`) en `src/scene/SceneEnvironment.tsx`. Tras evaluación técnica documentada en `SceneEnvironment.tsx`, se optó por mantener `gl.shadowMap.autoUpdate = true` en lugar de `<BakeShadows />` porque este último congela el mapa de sombras direccional global e inmovilizaría las sombras dinámicas del avatar en tercera persona, las esferas físicas de la plaza y la plataforma cinemática.
- [x] **Instrumentar modo debug de desarrollo (`leva`, monitor nativo R3F, `useHelper`, `<Physics debug />`):** `src/scene/DebugTools.tsx` se carga de forma *lazy* únicamente bajo `?debug=1`, montando `<Leva>` sincronizado a iluminación/niebla/IBL, tres `useHelper` (`DirectionalLightHelper`, `SpotLightHelper`, `PointLightHelper`), sincronización con `<Physics debug={debugPhysics || debugMode} />` y un monitor nativo R3F (`useThree(gl.info)` + `useFrame`: FPS, ms/frame, draw calls, triángulos, geometrías y texturas), sustituyendo limpiamente a `r3f-perf` debido a su conflicto irrecuperable de dependencias (`@react-three/drei@9.122.0` / React 18 frente a React 19). En navegación normal (`sin ?debug=1`) no se descarga ni monta el chunk `DebugTools` ni `leva`.
- [x] **Integrar Multimedia 3D:** `scripts/build-media.mjs` (`npm run media:build`, validado en `scripts/validate-assets.mjs`) genera localmente `public/assets/media/plaza-chime.wav` y `public/assets/media/portfolio-demo.webm`. Montado `<PositionalAudio>` en el faro central controlado por el botón accesible `Sonido / Silenciar` en `SceneOverlay.tsx` (`muted: true` inicial), y `useVideoTexture` en la pantalla principal de `02 · Proyectos` (`ZonePavilions.tsx`) dentro de `<VideoTextureBoundary>` + `<Suspense>` con fallback automático a `project-preview.png`.
- [x] **Generar componentes declarativos con `gltfjsx`:** creados en `src/scene/models/` (`AvatarModel.tsx`, `GalleryModel.tsx`, `SkillsModel.tsx`, `ContactModel.tsx`, `utils.ts`) con `useGLTF(url, "/draco/", true)` desestructurando `nodes` y `materials` para controlar sub-mallas clave (`SkeletonUtils.clone` + clips en `AvatarModel`, pantallas/barras en `GalleryModel`, anillo cinético `Copper_Matcap` en `SkillsModel`, sobre animado en `ContactModel`), manteniendo el contrato `report(id, "ready")` y `AssetBoundary`.

---

### Fase 3 — Cierre del curso (Sprint 4 y Despliegue)

- [x] **Implementar Shader personalizado (GLSL o TSL):** creados dos shaders GLSL botánicos/cartográficos en `src/scene/shaders/`:
  1. `PlazaBeaconShader.ts` en `Ground.tsx` (`PlazaBeaconAura`), con uniforms reactivos `uTime`, `uColor`, `uSecondaryColor`, `uIntensity`, `uEvening` y `uLowQuality` para el aura radial/Fresnel del faro central.
  2. `ZoneRingShader.ts` en `SceneAssets.tsx` (`ZoneStage`), con uniforms reactivos `uTime`, `uColor`, `uActive`, `uHover` y `uLowQuality` para anillos SDF alrededor de los 4 pabellones.
  Ambos respetan `prefersReducedMotion()` y ejecutan `dispose()` en `useEffect` al desmontar.
- [x] **Evaluar soporte WebGPU con fallback a WebGL 2:** implementado `src/scene/renderer.ts` (`hasWebGL2()`, `detectRendererCapabilities()`, `createProgressiveRenderer()`) con detección segura de `navigator.gpu` + `requestAdapter()`, modo opt-in `?renderer=webgpu` con carga diferida de `three/webgpu` y fallback automático e inmediato a WebGL 2 estándar sin romper `SceneBoundary.tsx`, `webglcontextlost` ni Chromium headless. Atributos `data-renderer-backend`, `data-webgpu-available` y `data-renderer-fallback` expuestos en `.canvas-container` y arquitectura documentada en `docs/architecture.md`.
- [x] **Agregar selector de calidad gráfica (`Alta` / `Baja`):** conectado `quality` de `src/scene/store.ts` al selector accesible `<select aria-label="Calidad gráfica">` en `src/ui/SceneOverlay.tsx` y expuesto `data-quality` en `.canvas-container`. En `Alta`: `dpr={[1, 1.5]}`, `shadows="percentage"`, `StaticContactShadows`, `Sparkles`, nubes completas, `Environment` activo, `shadow-mapSize` completo y detalle completo en shaders. En `Baja`: `dpr={1}`, `shadows="basic"`, desactiva `Sparkles`, `StaticContactShadows` y `Environment`, reduce nubes (`3` grupos, `segments={2}`), reduce `shadow-mapSize` (`512`) y luces secundarias, y activa `uLowQuality` en ambos shaders.
- [ ] **Despliegue completo y contacto real:**
  - *Listo y validado en el repositorio:* `npm run assets:validate`, `npm run typecheck`, `npm run build` (`dist/`), `netlify.toml` (build `npm run build`, publish `dist`, functions `netlify/functions`, redirect `/api/contact`, cabeceras de seguridad/caché), adaptador serverless `netlify/functions/contact.mjs`, `.env.example` y pruebas de contrato en `tests/contact-server.spec.ts`.
  - *Pendiente de credenciales y publicación externa del usuario:* configurar en Netlify las variables privadas del servidor (`RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM` con dominio verificado en Resend), completar los enlaces/datos reales pendientes en `src/content/portfolio.ts` (LinkedIn, correo público y CV), publicar en producción (Netlify o Vercel con función equivalente) y verificar el envío real en la URL pública final.
