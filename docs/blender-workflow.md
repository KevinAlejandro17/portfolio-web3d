# Flujo de Activos en Blender y Paridad Determinista (Sesiones 10 y 12)

Este documento describe el flujo completo de modelado en quads, revisión de normales, texturizado PBR `512px`–`1K`, doble canal UV, horneado en Cycles y exportación glTF con compresión Draco, implementado en [`scripts/export-assets.py`](../scripts/export-assets.py) y reproducido de forma determinista sin Blender mediante [`scripts/build-assets.mjs`](../scripts/build-assets.mjs).

---

## 1. Convenciones espaciales del proyecto

- **Escala métrica:** `1 unidad = 1 metro`.
- **Ejes y orientación:** En Blender se modela con `+Z` arriba y frente `-Y`; al exportar a glTF 2.0 (`export_yup=True`), el resultado queda en `+Y` arriba y frente `+Z` (necesario para la orientación de `VisitorModel` y los pabellones en [`src/scene/ZonePavilions.tsx`](../src/scene/ZonePavilions.tsx)).
- **Origen y límites:** Origen en el centro de la base (`bounds.min.y >= 0`). Cada activo debe respetar los límites de plataforma (`ancho X <= 3.6 m`, `altura Y <= 3.0 m`, `profundidad Z <= 3.4 m`) y mantenerse bajo `4.000` triángulos.

---

## 2. Modelado en Quads, Modificadores e Higiene (Sesión 10)

1. **Topología limpia en quads:**
   - Evitar triángulos degenerados o polos pinchados: usar cubos subdivididos + modificador `Cast` (`SPHERE`) para cascos, visores y núcleos (`quad_sphere`), cubos con `Bevel` (`segments=2`) para zócalos y gabinetes, `Mirror` en piezas simétricas y `Subdivision Surface` donde se requiera curvatura suave.
   - Todas las primitivas se conservan en quads durante el modelado y solo se triangulan al empaquetar los índices glTF/Draco.
2. **Limpieza antes de UVs y exportación:**
   - Aplicar transformaciones (`Ctrl + A > Rotation & Scale`).
   - En *Edit Mode* (`Mesh > Clean Up`): `Delete Loose` (vértices y aristas sueltas) y `Merge by Distance` (`0.0001 m`).
3. **Verificación de normales:**
   - Activar `Viewport Overlays > Face Orientation` y confirmar que todas las caras exteriores se muestran en **azul** (normales hacia afuera). Si aparece rojo, ejecutar `Mesh > Normals > Recalculate Outside` (`Shift + N`).

---

## 3. Texturas PBR `512px`–`1K`, Matcap y Pintura 3D

Los mapas locales residen en [`public/assets/textures/`](../public/assets/textures/):

| Textura | Resolución | Espacio | Uso |
| --- | --- | --- | --- |
| `stone-color.png` | `512×512` | `sRGB` | Albedo travertino arquitectónico (`Stone_PBR`) |
| `stone-normal.png` | `512×512` | `Non-Color` | Relieve normal de losas y biseles |
| `stone-roughness.png` | `512×512` | `Non-Color` | Rugosidad diferenciada losa / junta |
| `stone-metallic.png` | `512×512` | `Non-Color` | Trazas minerales (`metallicRoughnessTexture`) |
| `stone-occlusion.png` | `512×512` | `Non-Color` | Oclusión en juntas de piedra |
| `stone-displacement.png` | `512×512` | `Non-Color` | Mapa de altura para `displacementMap` (Fase 2) |
| `copper-matcap.png` | `512×512` | `sRGB` | Matcap cálido de cobre en `Accent_Matcap` (`skills.glb`) |
| `baked-lightmap.png` | `1024×1024` | `sRGB` | Atlas horneado sin solapamientos (`TEXCOORD_1`) |

Al trabajar en *Texture Paint* dentro de Blender sobre piezas importadas o personalizadas, guardar las imágenes modificadas como `.png` potencia de 2 antes de empacar o exportar.

---

## 4. Doble Mapa UV + Baking en Cycles (Sesión 12)

1. **Canal UV 1 (`UVMap` -> `TEXCOORD_0`):**
   - Mapeo de superficie para texturas repetibles (`Stone_PBR`).
   - Usar proyección métrica / *Smart UV Project* con costuras limpias; evitar *Cube Projection* cuando genere solapamientos en caras opuestas.
2. **Canal UV 2 (`Bake` -> `TEXCOORD_1`):**
   - En *Object Data Properties > UV Maps*, crear el segundo canal `Bake` y activar su **ícono de cámara** (`active_render = True`) para indicar a Cycles el destino del horneado.
   - Empaquetar islas con `Smart UV Project` / `Lightmap Pack` usando `island_margin >= 0.04` para eliminar cualquier solapamiento entre sub-mallas y evitar sangrado de mipmaps.
3. **Configuración de horneado en Cycles:**
   - Motor `Cycles`, pruebas iniciales a `256` samples, imagen destino `1024×1024` o `2048×2048` (`Non-Color` / `sRGB` según pase).
   - En el *Shader Editor* de cada material participante, crear un nodo `Image Texture` **sin conectar** apuntando a la imagen de bake y dejarlo **seleccionado como nodo activo**.
   - Ejecutar `Bake` (`Type: Ambient Occlusion` o `Combined`, `Margin: 4 px`) y guardar la imagen externa (`Image > Save As` en `public/assets/textures/baked-lightmap.png`).
4. **Dos opciones de integración en R3F:**
   - **Híbrida PBR + AO horneada (actual en el proyecto):** `occlusionTexture` en glTF apunta al mapa horneado con `texCoord: 1`; [`src/scene/SceneAssets.tsx`](../src/scene/SceneAssets.tsx) conserva `aoMap.channel = 1` y `aoMapIntensity` calibrado (`0.5`–`0.72`) para evitar manchas oscuras.
   - **Bake completo sin materiales (`--no-materials` en `scripts/export-assets.py`):** exporta el GLB con `export_materials='NONE'` y aplica la textura horneada única directamente en R3F sobre el canal `uv1`.

---

## 5. Exportación con Draco y Validación 100 % Local

- En Blender (`File > Export > glTF 2.0`):
  - Formato: `glTF Binary (.glb)`.
  - `Include`: selección activa, `+Y Up`, aplicar modificadores (`export_apply=True`).
  - `Data > Mesh`: `UVs`, `Normals`, `Tangents`, `Compression` (Draco) activado (`Level 6`, `Position 14 bits`, `Normal 10 bits`, `Texcoord 12 bits`).
- En el proyecto React Three Fiber:
  - El decodificador Draco reside **exclusivamente en [`public/draco/`](../public/draco/)** (`draco_decoder.js`, `draco_decoder.wasm`, `draco_wasm_wrapper.js`), copiado desde `node_modules/three/examples/jsm/libs/draco/gltf/`.
  - [`src/scene/SceneAssets.tsx`](../src/scene/SceneAssets.tsx) configura `useGLTF.setDecoderPath("/draco/")`, `useGLTF(asset.url, "/draco/", true)` y `useGLTF.preload(asset.url, "/draco/", true)` para impedir cualquier petición a `gstatic.com` u otros CDN.

---

## 6. Regeneración determinista sin Blender

Cuando Blender no está disponible en el equipo de desarrollo o CI, el script [`scripts/build-assets.mjs`](../scripts/build-assets.mjs) ejecuta el pipeline equivalente en Node.js (`@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, `draco3dgltf`, `pngjs`):

```sh
npm run assets:build
npm run assets:validate
```

Si Blender sí está instalado en `PATH`, se puede ejecutar alternativamente:

```sh
npm run assets:export
npm run assets:validate
```
