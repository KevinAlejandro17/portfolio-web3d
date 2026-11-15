# Verificación · Sprint 3

Fecha: 4 de noviembre de 2026 (UTC). Base: `80f21e74813476c3bb6721ce65c0050fddc833db`. Alcance y criterios pendientes: [implementación](sprint-3-implementation.md).

Resultado final: **27/27 pruebas pasan**, 0 fallidas, 0 omitidas y 0 inestables; suite completa en aproximadamente 1 minuto 40 segundos. `npm run build`, su comprobación TypeScript y `npm run typecheck` pasan. Sintaxis del backend y `git diff --check` correctos.

[Informe de resultados](evidence/sprint-3/test-results.json) · [Orbital escritorio](evidence/sprint-3/desktop-orbit.png) · [Orbital móvil](evidence/sprint-3/mobile-orbit.png) · [Tercera persona horizontal](evidence/sprint-3/landscape-third-person.png) · [Galería](evidence/sprint-3/desktop-galeria.png) · [Detalle](evidence/sprint-3/desktop-detalle-portafolio.png) · [Perfil y habilidades móvil](evidence/sprint-3/mobile-sobre-mi.png) · [Contacto móvil](evidence/sprint-3/mobile-contacto.png) · [Stand seleccionado](evidence/sprint-3/stand-hover.png).

## Comandos reproducibles

```sh
npm ci
npm run typecheck
npm run build
node --check netlify/functions/contact.mjs
CHROMIUM_PATH=/usr/bin/chromium PLAYWRIGHT_JSON_OUTPUT_FILE=work/sprint-3-test-results.json npx playwright test --reporter=list,json
```

También se puede instalar Chromium con Playwright y omitir `CHROMIUM_PATH`. La configuración arranca el build de producción y Vite preview en 4173, con un único worker. `work/` contiene el informe JSON completo y capturas temporales; una selección revisada se conserva en `docs/evidence/sprint-3/`.

## Cobertura automatizada

| Archivo | Escenarios | Evidencia |
| --- | ---: | --- |
| `tests/portfolio.spec.ts` | 6 | Bienvenida, teclado/puntero orbital, zoom/límites, restauración, foco, móvil/horizontal, pérdida/recuperación gráfica |
| `tests/navigation.spec.ts` | 6 | Enlaces directos, recarga, historial, foco, mapa, destinos HTML sin descargar renderer, alternativa sin WebGL y recuperación |
| `tests/assets.spec.ts` | 3 | Modelos diferidos, cuatro descargas GLB y caché reutilizada, mismo origen, carga normal sin errores JS/consola, fallo y recuperación GLB/Matcap |
| `tests/physics.spec.ts` | 2 | Motor Rapier real: gravedad, suelo, todos los pedestales, cambio de dirección, cuatro paredes y diagonales; velocidad a 30/60/120 pasos/s; normalización y alias/opuestos |
| `tests/interactivity.spec.ts` | 7 | Movimiento real en Canvas, keyup, blur de ventana/Canvas, visibilitychange, desmontaje y modos de cámara; seguimiento; raycasting/hover y teclado equivalente; filtros/detalle/contexto; paneles; datos incompletos renderizados; validación y estados del formulario; avatar conducido contra plaza y límite |
| `tests/contact-server.spec.ts` | 2 | Validación y configuración ausente sin llamar al proveedor; rechazo de origen/método/clave inválidos; reenvío de idempotencia/reply-to; error HTTP/red, respuesta sin ID y aceptación simulada |
| `tests/visual.spec.ts` | 1 | Siete vistas/modos en cada viewport: galería, detalle, perfil/habilidades, contacto, lista y ambos modos 3D. Sin desbordamiento horizontal; capturas |

Las 15 pruebas existentes se conservan. Las 12 nuevas completan 27 escenarios. La prueba de ausencia de renderer también comprueba que los destinos HTML no solicitan el chunk de físicas ni GLB/WASM. Las colisiones se prueban con Rapier y la configuración compartida y, adicionalmente, conduciendo el avatar desde el teclado en el navegador. Los límites de las aserciones contemplan la tolerancia numérica del solver; no permiten que la cápsula salga del suelo.

La ocultación de pestaña se comprueba mediante un evento de visibilidad controlado. Esto verifica la limpieza de entradas, no sustituye una comprobación en dispositivos reales o la suspensión del navegador del sistema operativo.

## Revisión visual manual

Se inspeccionaron las capturas generadas; la mera captura automatizada no se contabiliza como revisión visual. Tamaños: escritorio **1440×1000**, móvil **390×844** y horizontal **844×390**.

Se revisaron composición orbital, avatar/cámara de tercera persona, resaltado del stand, galería, detalle, perfil/habilidades y contacto. El selector, ayuda y restauración se reorganizan en móvil. La lectura de contenido ocurre fuera del Canvas y no queda tapada por objetos de la escena. En tercera persona las zonas pueden salir del encuadre; los destinos HTML continúan disponibles. No se evaluó rendimiento de GPU de dispositivos físicos ni otros motores de navegador.

Durante la primera pasada se detectó que el selector de cámara cubría el reintento de Matcap en móvil. Se elevó el bloque de recuperación y se reubicó la alternativa HTML del stand; la regresión de Matcap verifica ahora que el botón sea accionable con un clic normal, sin forzar el evento. Las pruebas de seguimiento esperan el primer frame y la estabilización del modo. El raycasting apunta a una malla visible del monitor, evitando el hueco entre los dos stands.

## Límites reales

- No se pudo abrir la referencia Netlify: se comparó con el atlas del repositorio, no con un despliegue accesible.
- El backend opcional no se desplegó. No hay proveedor, destinatario, remitente ni secretos confirmados. Los resultados aceptados de contacto son **mocks de prueba**. La aceptación y entrega real de W3D-21 siguen bloqueadas y sin verificar.
- No se inventaron proyectos, enlaces profesionales, trayectoria ni CV. Solo hay un proyecto verificable y satisface ambos filtros de categoría.
- Build/TypeScript no muestran errores. Vite avisa del tamaño de los módulos 3D: Canvas ~996 kB y físicas/WASM ~2264 kB sin comprimir (~273/~839 kB gzip). Están separados del HTML y se cargan al explorar. El perfilado/optimización avanzada queda para Sprint 4.
- Los modelos y sus hashes del Sprint 2 no cambian; se verifican regresiones de carga/caché, sin repetir una exportación Blender o validación geométrica innecesaria.
- La DoD exige integrar en main/develop. Ningún PR se fusionó y ninguna tarea se marca Finalizado; el Sprint 3 permanece planificado.
