# Adaptación del Sprint 1 al diseño v2

Revisión: 3 de noviembre de 2026 (America/Bogota).

Orden de implementación: W3D-29 → W3D-10 → W3D-11 → W3D-12.

## Entrega

- **W3D-29:** rutas hash y estado de navegación independientes del Canvas. Los destinos HTML tienen enlaces directos, historial, recuperación tras recarga y foco en títulos/secciones. La lectura en lista no descarga el módulo 3D. Los límites de error y el ciclo de vida gráfico afectan solo al mundo.
- **W3D-10:** cabecera con Proyectos, Sobre mí, Contacto y Vista en lista; acción secundaria Ir a proyectos y cuatro zonas accionables. Se conservan bienvenida, maqueta y entrada/salida sin recarga.
- **W3D-11:** etiquetas del mundo enlazadas a los mismos destinos que bienvenida y mapa. Mapa HTML con orientaciones, plaza, entrada por el sur y coordenadas desplegables. La alternativa ante WebGL ausente o contexto perdido permite leer el portafolio en lista y volver a montar la escena.
- **W3D-12:** ayuda de cámara desplegable con ratón, táctil y teclado; foco visible; enlaces y controles HTML funcionan sin mover la cámara. Se conservan objetivo, límites, zoom, órbita y restauración existentes.

Los destinos de contenido son utilizables con información comprobable de este repositorio: perfil breve, habilidades del stack, proyecto Portafolio espacial, su repositorio y perfil GitHub. No se incorporan proyectos ficticios, correos ni trayectoria inventada. La galería completa con filtros, los contenidos definitivos, el formulario, los activos y la ficha móvil completa continúan en W3D-19, W3D-20, W3D-21, W3D-35 y W3D-23, según su alcance. El atlas conserva la propuesta completa de nueve vistas.

## Arquitectura

`ui/routes.ts` resuelve las rutas y centraliza `ZONE_DESTINATIONS`; `SiteNavigation` ofrece los accesos generales. `ContentViews` y `SpatialMap` renderizan HTML sin depender de Three.js. `App` monta la escena diferida únicamente en `#exploracion`. Mundo, mapa y bienvenida usan los mismos identificadores de zona. `SceneBoundary` y `PortfolioCanvas` presentan una salida accesible a `#lista` cuando el renderizado falla.

## Verificación

`npm run build` pasa. Las doce pruebas Playwright pasan en Chromium: seis regresiones de la entrega inicial y seis escenarios nuevos de navegación. Se comprueban enlaces directos, recarga e historial, foco en Habilidades/Proyectos, ausencia de descarga del módulo 3D desde lista, todos los destinos del mapa, caída de WebGL, recuperación de contexto, ayuda con teclado y ausencia de desbordamiento horizontal en siete destinos móviles. Las pruebas originales conservan navegación por puntero/teclado, restauración, tamaños 1440×1000, 390×844 y 844×390 y límites tras 500 pasos por dirección.

Las capturas se guardan en `work/` y se revisan en escritorio y móvil. La comprobación móvil usa viewports de Chromium, no dispositivos físicos. Sigue existiendo el aviso de tamaño del módulo 3D (aproximadamente 916 kB sin comprimir); la optimización avanzada pertenece al Sprint 4.

Una repetición detectó una pérdida de contexto durante el arranque antes de registrar el listener de la escena. La captura del evento se registra ahora desde el contenedor HTML antes de los efectos de la escena, con limpieza al desmontar. Se mantiene la prueba que dispara la pérdida justo después de montar los elementos del mundo para cubrir ese intervalo.

El estado Finalizado requiere integración del PR en main o develop. La documentación histórica y la especificación del atlas se conservan; este registro describe la adaptación implementada y sus límites.
