# Kevin Abadia · Portafolio 3D

Portafolio fullstack con exploración espacial 3D en React 19, Vite, TypeScript, Three.js, React Three Fiber, Drei y Rapier, acompañado de una ruta de lectura HTML accesible e independiente del motor 3D.

## Capacidades implementadas (Fases 1–3)

- **Navegación dual accesible (`src/ui/`, `src/content/`):** bienvenida (`#bienvenida`), mundo 3D (`#exploracion`), mapa espacial (`#mapa`), galería con filtros persistentes (`#galeria`), detalle de proyecto (`#detalle/{id}`), perfil (`#sobre-mi`), lectura completa en lista (`#lista`) y contacto (`#contacto`). Las vistas HTML nunca descargan `PortfolioCanvas`, `PhysicsWorld`, `.glb` ni `wasm`.
- **Activos 100 % locales (`public/assets/`, `public/draco/`, `public/fonts/`):** 4 modelos GLB en quads con compresión Draco (`avatar.glb` riggeado con 12 articulaciones y 4 clips `Idle`/`Walk`/`Run`/`Jump`, `gallery.glb`, `skills.glb` con Matcap, `contact.glb`), texturas PBR `512px`–`1K` (`stone-*`, `copper-matcap`, `baked-lightmap`), mapas HDRI locales (`daylight.hdr`, `evening.hdr`), fuentes locales (`woff` + `typeface.json`), emblema SVG y multimedia local (`plaza-chime.wav` con `<PositionalAudio>` y `portfolio-demo.webm` con `useVideoTexture` + fallback PNG).
- **Físicas e interactividad (`src/scene/`):** estado centralizado en `zustand` (`src/scene/store.ts`), entrada de teclado vía `<KeyboardControls>` / `useKeyboardControls`, tercera persona con salto, sprint, rotación orbital de cámara con evitación de obstáculos y joystick táctil móvil (`src/ui/VirtualJoystick.tsx`), sensores de zona Rapier, 3 orbes dinámicos con impulsos, plataforma cinemática y modo `?debug=1` *lazy* (`leva`, `useHelper`, telemetría R3F sobre `gl.info` y `<Physics debug />`).
- **Shaders GLSL personalizados (`src/scene/shaders/`):** `PlazaBeaconShader.ts` (aura radial/Fresnel cartográfica en el faro central) y `ZoneRingShader.ts` (anillos SDF reactivos a `hovered` y `focus` alrededor de los 4 pabellones), ambos respetando `prefersReducedMotion()`, `uLowQuality` y con liberación explícita `dispose()`.
- **Detección progresiva WebGPU y fallback a WebGL 2 (`src/scene/renderer.ts`):** comprobación segura de `hasWebGL2()` y `navigator.gpu.requestAdapter()`, opt-in experimental mediante `?renderer=webgpu` y fallback automático e inmediato a WebGL 2 estándar cuando no hay adaptador o falla la inicialización, preservando `SceneBoundary.tsx` y la recuperación ante `webglcontextlost`. Ver límites y arquitectura en `docs/architecture.md`.
- **Selector de calidad gráfica (`Alta` / `Baja`):** conectado en `SceneOverlay.tsx` y `DebugTools.tsx` para alternar DPR (`[1, 1.5]` vs `1`), sombras (`percentage` vs `basic`), `StaticContactShadows`, `Environment` HDRI, `Sparkles`, densidad de nubes, `shadow-mapSize`, intensidad de luces secundarias y detalle `uLowQuality` en shaders.

## Desarrollo y generación de activos

Requiere Node.js 22.12 o posterior.

```sh
npm ci
npm run assets:build      # Regenera los 4 GLB Draco, PBR y lightmap en public/assets/
npm run env:build         # Regenera daylight.hdr y evening.hdr en public/assets/env/
npm run media:build       # Regenera plaza-chime.wav y portfolio-demo.webm en public/assets/media/
npm run assets:validate   # Valida HDRs, multimedia, texturas, Draco, skins y Khronos gltf-validator
npm run dev               # Servidor de desarrollo Vite (puerto 5173)
npm run typecheck         # Comprobación estricta de TypeScript
npm run build             # TypeScript + build de producción en dist/
npm run preview           # Previsualización local del build estático
```

Para la primera ejecución de `npm run assets:validate` tras clonar en limpio, instala `gltf-validator` en `work/validation-tools`:

```sh
npm install --prefix work/validation-tools --cache work/npm-cache --no-audit --no-fund gltf-validator@2.0.0-dev.3.10
```

Si dispones de Blender 4.3+ en `PATH`, `npm run assets:export` ejecuta el flujo equivalente documentado en `docs/blender-workflow.md`.

## Estructura del repositorio

- `src/ui/`: interfaz HTML accesible, rutas hash, límite de error y HUD del mundo 3D.
- `src/content/`: datos verificados (`portfolio.ts`), galería, perfil y validación del formulario de contacto.
- `src/scene/`: renderizador (`renderer.ts`), shaders GLSL (`shaders/`), modelos declarativos (`models/`), entorno, físicas, cámara y estado `zustand`.
- `netlify/functions/`: función serverless `/api/contact` (`contact.mjs`) para envío mediante Resend.
- `scripts/`: generadores deterministas locales y validación de activos.
- `tests/`: pruebas automatizadas con Playwright (navegación, activos, físicas, interactividad, servidor de contacto y capturas visuales).
- `docs/`: arquitectura, pipeline de activos, brechas del curso y registro de verificación.

## Recorrido y controles

- **Orbital:** arrastrar para girar, rueda o pellizco para zoom; clic en un pabellón o prop para enfocar, doble clic para abrir la ruta HTML equivalente, clic derecho para enfocar o limpiar selección, `Escape` para salir del foco; con foco en `<canvas>`: flechas, `+/−` e `Inicio`.
- **Tercera persona:** con foco en `<canvas>`, `WASD` o flechas para caminar, `Shift` para correr, `Espacio` para saltar, `Q`/`E` o arrastre para rotar la cámara; en pantallas táctiles/móvil se muestra la palanca virtual con botones `Correr` y `Saltar`.
- **Controles de escena:** selectores `Cámara` (`Orbital` / `Tercera persona`), `Luz` (`Día` / `Atardecer`), `Calidad` (`Alta` / `Baja`), `Sonido / Silenciar` y `Ver colliders` (más `?debug=1` en desarrollo para `Leva`, helpers de luz y telemetría R3F).

## Verificación con Playwright

```sh
npx playwright install chromium
npm test
```

En entornos con Chromium preinstalado se puede definir `CHROMIUM_PATH=/usr/bin/chromium npm test`. La suite compila y levanta `npm run preview -- --port 4173` sobre `http://127.0.0.1:4173`, verificando ausencia de peticiones externas y guardando capturas de inspección en `work/` (ignorado por Git).

## Despliegue y contacto real (pendiente de configuración del usuario)

El proyecto está preparado en el repositorio para desplegarse en **Netlify** mediante `netlify.toml`:

1. Conecta el repositorio en Netlify (Build command: `npm run build`, Publish directory: `dist`, Functions directory: `netlify/functions`, Node `22`).
2. `netlify.toml` redirige `POST /api/contact` a `/.netlify/functions/contact` (`200`) y aplica cabeceras de seguridad y caché para `/assets/*`, `/draco/*` y `/fonts/*`.
3. En **Netlify → Site configuration → Environment variables**, define las tres variables privadas del servidor (ver plantilla en `.env.example`, **nunca** con prefijo `VITE_`):
   - `RESEND_API_KEY`: clave API privada de Resend.
   - `CONTACT_TO`: correo real de destino donde recibir los mensajes.
   - `CONTACT_FROM`: remitente verificado en tu dominio dentro de Resend.
4. *(Alternativa Vercel)*: el build estático (`npm run build` -> `dist`) funciona directamente en Vercel, pero el endpoint `/api/contact` actual está implementado para Netlify Functions (`netlify/functions/contact.mjs`); en Vercel requeriría mover el adaptador a `api/contact.js`.

**Elementos que permanecen pendientes de publicación/datos reales del autor** (no inventados en el código):
- Variables de servidor (`RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM`) y prueba real de entrega en producción (`npm run preview` no ejecuta funciones Netlify; `tests/contact-server.spec.ts` valida el contrato con mocks).
- Enlaces/datos personales pendientes en `src/content/portfolio.ts`: perfil de **LinkedIn**, dirección de **correo público** y enlace/documento de **CV**.
- URL pública definitiva del despliegue React 3D (actualmente solo existen los wireframes históricos en `wireframes-netlify/`).
