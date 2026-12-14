# Activos 3D

Modelos originales optimizados para la Fase 1.2: `models/avatar.glb`, `gallery.glb`, `skills.glb` y `contact.glb`, construidos con topología en quads, doble canal UV (`TEXCOORD_0` PBR + `TEXCOORD_1` Bake) y compresión `KHR_draco_mesh_compression` (decodificados localmente desde `/draco/`).

Las texturas PBR (`512×512`), `copper-matcap.png` (`512×512`) y el atlas horneado `baked-lightmap.png` (`1024×1024`) residen en `textures/` y se embeben en cada GLB según corresponde. `manifest.json` registra pesos comprimidos y sin comprimir, triángulos, quads, canales UV, texturas y hashes SHA-256. Ver `../../docs/assets-pipeline.md` y `../../docs/blender-workflow.md` para reproducir y validar la exportación.

La representación estilizada no es un retrato del desarrollador. La galería representa el portafolio; no acredita proyectos adicionales.
