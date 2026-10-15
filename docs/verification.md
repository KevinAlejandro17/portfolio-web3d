# Verificación del Sprint 1

Fecha de revisión: 15 de octubre de 2026. Entorno: Node.js 24, npm 11 y Chromium mediante Playwright. Renderizado WebGL 2 por software en el entorno de desarrollo.

Resultado: build y tipos correctos; **6 de 6 pruebas de navegador y límites pasan**. Tras ajustar el encuadre móvil y la leyenda horizontal, se repitieron los dos escenarios afectados y ambos pasan.

## Matriz de aceptación

| Jira           | Resultado implementado                                                                 | Evidencia reproducible                                                                                           |
| -------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| W3D-27 / TS-01 | React 19, Vite, TypeScript, Three.js, R3F y Drei; interfaz, escena y activos separados | `npm ci`, `npm run dev`, `npm run build`                                                                         |
| W3D-28 / TS-02 | Wireframes escritorio/móvil; mapa y recorrido About → Projects → Skills → Contact      | Abrir `docs/wireframes.html`; coordenadas en `src/scene/world.ts`                                                |
| W3D-29 / TS-03 | Canvas, cámara, entorno, suelo y blockout independientes                               | Build, montaje y cuatro etiquetas en el navegador                                                                |
| W3D-10 / US-01 | Nombre, presentación y acción visible; transición sin recargar                         | Prueba de bienvenida: documento conservado al entrar y salir, foco transferido, Canvas ausente antes de explorar |
| W3D-11 / US-02 | Cielo procedural, superficie, cuatro zonas y Canvas adaptable                          | Pruebas en 1440×1000, 390×844 y 844×390; fallback sin WebGL y recuperación tras interrupción                     |
| W3D-12 / US-03 | Órbita, zoom, límites, teclado y restauración                                          | Prueba de arrastre, flechas, Home y botón; 500 pasos por dirección/zoom con verificación de distancia y ángulo   |

## Decisiones y límites

- La bienvenida no descarga el renderizador 3D. La escena se carga por separado al explorar; el build avisa del tamaño de ese módulo (aproximadamente 916 kB sin comprimir). El profiling y optimización avanzada corresponden al Sprint 4.
- Las posiciones se comparten entre las geometrías y las etiquetas HTML. La proyección de etiquetas usa el mismo árbol HTML, evitando errores de montaje/desmontaje de raíces adicionales.
- La cámara conserva el objetivo en la plaza. Distancia: 16–38 unidades; ángulo polar: 0.35–1.2 radianes. No se permite pan. El límite interior queda fuera del volumen del blockout.
- Se revisan consola del navegador y errores JavaScript en el recorrido normal. Las rutas sin WebGL y de contexto interrumpido se simulan explícitamente.
- La adaptación móvil se valida con tamaños de viewport; no sustituye la comprobación en dispositivos físicos o Safari/Firefox. Los gestos usan OrbitControls de Drei.
- Se usan primitivas e iluminación local; no hay modelos, texturas, fuentes ni APIs remotas necesarias para renderizar la experiencia.
- No hay información de proyectos ni contactos inventada. Los modelos y contenido final, físicas y despliegue quedan para sus sprints.

## Entrega Git/Jira

Cada tarea tiene su commit de implementación. Las pruebas del conjunto y los ajustes derivados están en el commit final de navegación. Los commits se publican en `feat/sprint-1-foundations` y se enlazan en Jira.

La integración mediante PR en `main` o `develop` sigue pendiente: la revisión automática del entorno rechazó el push de la rama principal sin autorización específica. Por esa condición de la DoD, las tareas permanecen en **En revisión**; no se cierra el sprint.
