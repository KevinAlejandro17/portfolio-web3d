# Verificación · Sprint 2

Fecha de revisión: 3 de noviembre de 2026 (America/Bogota). La rama se construye sobre la adaptación del Sprint 1 del PR #3; ambos sprints conservan su estado de integración por separado.

| Tarea | Entrega | Evidencia |
| --- | --- | --- |
| W3D-13 | Stands de proyectos en GLB, con ubicación, orientación y escala conservadas | Carga de `gallery.glb`; revisión visual del mundo |
| W3D-14 | Representación estilizada KA en la zona Sobre mí | `avatar.glb`, altura 2.66 m y ancho 1.8 m; dentro de su plataforma |
| W3D-15 | Mapas PBR y Matcap en activo secundario | Validación de referencias a texturas embebidas y Matcap local; revisión de materiales en navegador |
| W3D-16 | Cielo, luces base/acento y sombras | Preset daylight, mallas con castShadow/receiveShadow; capturas escritorio/móvil |
| W3D-30 | Carga/precarga, caché y recuperación por activo | Pruebas de carga local diferida, reutilización, fallo GLB, fallo Matcap y reintento |
| W3D-31 | Fuente Blender, exportación y validación reproducibles | `scripts/export-assets.py`, manifiesto y validador Khronos |
| W3D-32 | Presets reutilizables de luces y sombras | `src/scene/lighting.ts` y componente SceneEnvironment parametrizado |

## Resultados de activos

| Modelo | Bytes | Triángulos | Tamaño X×Y×Z (m) |
| --- | ---: | ---: | --- |
| Avatar | 76.540 | 1.396 | 1.8 × 2.66 × 1.6 |
| Galería | 143.296 | 3.252 | 3.1 × 1.9 × 2.118 |
| Habilidades | 69.716 | 1.208 | 2.6 × 2.35 × 1.9 |
| Contacto | 45.120 | 648 | 2.6 × 1.825 × 2.0 |

Total de modelos: 334.672 bytes (aproximadamente 327 KiB) y 6.504 triángulos. El validador Khronos devuelve **cero errores y cero advertencias** en los cuatro archivos. Se comprueban además hashes, tamaño, buffers embebidos, tipos de mapas y límites geométricos después de las transformaciones.

## Navegador

Resultado final: **15 de 15 pruebas Playwright pasan**, y `npm run build` finaliza con la comprobación de TypeScript correcta. En la primera ejecución, la comprobación de origen confundía las URLs blob locales de imágenes embebidas con recursos externos; se corrigió para comparar orígenes reales. La suite final también valida que no haya errores JavaScript o de consola en la carga normal.

La suite reúne las doce pruebas del Sprint 1 y tres escenarios nuevos: carga diferida local y caché sin errores; fallo y recuperación de un GLB sin perder las otras zonas; fallo/reintento del Matcap con encuadres móvil y horizontal. Las pruebas comprueban que los recursos de red permanecen en el mismo origen; las imágenes embebidas usan URLs blob locales.

Se revisan imágenes de escritorio 1440×1000, móvil 390×844 y horizontal 844×390. Se conservan navegación directa, teclado, límites de cámara, mapa y lectura sin WebGL. El registro reproducible de pruebas y capturas queda en `work/`, excluido de Git.

## Límites de la entrega

Los activos son originales y estilizados, no modelos finales aportados por el usuario. Los stands no inventan proyectos adicionales. No se añaden todavía físicas, animaciones del avatar ni selección de stands por raycasting: corresponden al Sprint 3. La prueba móvil usa Chromium con viewports, no dispositivos físicos. El módulo 3D sigue generando el aviso conocido de tamaño del bundle; su profiling corresponde al Sprint 4.

Las tareas quedan En revisión hasta integrar el PR en main o develop, según su definición de hecho. No se cierra ni se inicia automáticamente ningún sprint ni se publica un nuevo despliegue en Netlify.
