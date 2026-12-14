# Activos 3D · Pipeline de Fase 1.2 (Quads, PBR 512px–1K, Doble UV y Draco)

Los 4 modelos principales (`avatar.glb`, `gallery.glb`, `skills.glb`, `contact.glb`), las texturas PBR/Matcap/Lightmap y el decodificador Draco son **100 % locales y reproducibles**.

- **Generador determinista en Node (ejecutado y validado localmente):** [`scripts/build-assets.mjs`](../scripts/build-assets.mjs) con `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, `draco3dgltf` y `pngjs`.
- **Flujo equivalente en Blender 4.3+:** [`scripts/export-assets.py`](../scripts/export-assets.py) documentado en detalle en [`docs/blender-workflow.md`](./blender-workflow.md).

La representación del desarrollador es una figura estilizada y arquitectónica, sin pretender semejanza física ni incluir proyectos, métricas o clientes ficticios.

## Reproducir y validar

Desde la raíz del repositorio:

```sh
npm ci
npm run assets:build
npm install --prefix work/validation-tools --cache work/npm-cache --no-audit --no-fund gltf-validator@2.0.0-dev.3.10
npm run assets:validate
npm run typecheck
npm run build
npm test
```

Si Blender está instalado en `PATH`, también puede ejecutarse `npm run assets:export` para correr el flujo equivalente con Cycles. El informe técnico de validación queda en `work/asset-validation.json`.

## Convenciones geométricas y de presupuesto

1. **Escala y orientación:** Escala métrica (`1 u = 1 m`), origen en el centro de la base (`bounds.min.y >= -0.001`), `+Y` arriba y frente `+Z`.
2. **Límites espaciales:** Cada activo se mantiene dentro de su plataforma (`X <= 3.6 m`, `Y <= 3.0 m`, `Z <= 3.4 m`), comprobado por [`scripts/validate-assets.mjs`](../scripts/validate-assets.mjs) tras decodificar la geometría Draco y aplicar jerarquías de nodos.
3. **Topología en quads y biseles:** Todas las sub-mallas (`avatar_plinth`, `suit`, `helmet`, `visor`, `display_frame_left`, `knowledge_ring`, `mail_box`, `envelope`, etc.) se construyen íntegramente en **quads** (`box`, `sphere`, `cylinder`, `torus` en quads sin polos triangulares) y solo se triangulan al empaquetar índices/Draco en glTF, manteniéndose debajo de `4.000` triángulos por activo.
4. **Tangentes:** Las superficies con mapa normal (`Stone_PBR`) incluyen atributo `TANGENT` (`VEC4`) calculado por vértice, logrando **0 errores y 0 advertencias** en Khronos `gltf-validator`.

## Materiales PBR `512px`–`1K`, Matcap y Doble UV / Baking

- **`Stone_PBR` (`512×512`):** `stone-color.png` (`sRGB`), `stone-normal.png` (`Non-Color`), `stone-roughness.png`, `stone-metallic.png` (empaquetados en `metallicRoughnessTexture`), `stone-occlusion.png` y `stone-displacement.png` (preparado para `displacementMap` en Fase 2).
- **`Accent_Matcap` (`512×512`):** [`src/scene/SceneAssets.tsx`](../src/scene/SceneAssets.tsx) sustituye únicamente el material `Accent_Matcap` en `skills.glb` por un `MeshMatcapMaterial` con `/assets/textures/copper-matcap.png` y anima de forma independiente el ensamblaje cinético (`kinetic_assembly`), manteniendo el zócalo firme sobre la plataforma.
- **Doble canal UV (`TEXCOORD_0` + `TEXCOORD_1`) y `baked-lightmap.png` (`1024×1024`):**
  - `TEXCOORD_0` controla el mapeo PBR de superficie.
  - `TEXCOORD_1` forma un atlas sin solapamientos dividido en 4 cuadrantes dentro de `/assets/textures/baked-lightmap.png`, conectado mediante `occlusionTexture` (`texCoord: 1`) y preservado en R3F (`aoMap.channel = 1`, `aoMapIntensity` en `0.5`–`0.72`).

## Carga, Draco 100 % local y aislamiento de fallos

- Los archivos del decodificador Draco (`draco_decoder.js`, `draco_decoder.wasm`, `draco_wasm_wrapper.js`) residen localmente en [`public/draco/`](../public/draco/), copiados desde `node_modules/three/examples/jsm/libs/draco/gltf/`.
- [`src/scene/SceneAssets.tsx`](../src/scene/SceneAssets.tsx) fija `useGLTF.setDecoderPath("/draco/")` y pasa `"/draco/"` explícitamente a `useGLTF` y `useGLTF.preload`.
- Ninguna vista HTML (`#bienvenida`, `#lista`, `#mapa`, `#galeria`, `#sobre-mi`, `#contacto`) descarga `.glb`, `/draco/`, `wasm`, `PortfolioCanvas` ni `PhysicsWorld`.
- En `#exploracion`, Playwright verifica en [`tests/assets.spec.ts`](../tests/assets.spec.ts) que todas las peticiones de red (GLBs, texturas, fuentes y decodificador Draco) pertenezcan exclusivamente al origen local `http://127.0.0.1:4173`, sin peticiones a `gstatic.com` u otros CDN.
