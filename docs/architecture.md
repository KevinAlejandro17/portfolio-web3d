# Arquitectura · Sprint 1

La navegación HTML y su independencia gráfica se describen en [sprint-1-v2-implementation.md](sprint-1-v2-implementation.md). El apartado de adaptación prevista conserva el contexto de planificación anterior.

La interfaz HTML y el mundo 3D tienen ciclos de vida separados. La bienvenida carga primero y la escena se importa al explorar. No se descargan modelos, texturas ni fuentes externas.

## Módulos previstos

- `ui/Welcome`: presentación y entrada a la experiencia.
- `ui/SceneOverlay`: orientación y acciones fuera del Canvas.
- `scene/PortfolioCanvas`: renderizador, carga y alternativa sin WebGL.
- `scene/SceneCamera`: cámara inicial; `CameraControls`: navegación acotada.
- `scene/SceneEnvironment`: cielo, iluminación y fondo.
- `scene/Ground`: superficie del mundo.
- `scene/Blockout`: composición mediante primitivas sustituibles.
- `scene/world`: datos de posición y color de las cuatro zonas.

Ver `wireframes.html` para los bocetos de escritorio/móvil y el flujo espacial. Los datos de ese mapa serán compartidos por las geometrías y las etiquetas para evitar divergencias.

## Adaptación prevista a la versión 2

La especificación vigente está en `design-v2.md`. El atlas de nueve vistas documenta navegación directa, mapa y lectura en lista. Es un prototipo HTML independiente: no constituye una implementación de esas rutas en React.

W3D-29 debe preparar la navegación y los destinos HTML fuera del ciclo de vida del Canvas; los errores de WebGL no deben impedir acceder a la lectura en lista. Mundo, mapa y lista deben compartir identificadores de zonas y destinos. Los datos y componentes completos de contenido se coordinan con W3D-35 y las historias W3D-19, W3D-20 y W3D-21. La base React/Vite/R3F de W3D-27 y las posiciones de `scene/world` siguen siendo válidas.

## Extensión Sprint 3

`src/content/portfolio.ts` contiene los datos verificados; sus componentes HTML se comparten entre galería, detalle, perfil y lista. No importan el motor 3D. `ProjectGallery` conserva el filtro de sesión incluso al desmontar. `src/scene/input.ts` centraliza las teclas del avatar; `useInteraction` comparte el comportamiento de selección y hover.

`PortfolioCanvas` carga `PhysicsWorld` de forma diferida dentro de WebGL. El mundo físico utiliza colliders explícitos de `physics.ts` y un paso fijo; `AvatarController` actualiza velocidad horizontal y sigue la posición real del cuerpo. `CameraControls` solo existe en Orbital; tercera persona controla su propia cámara. Las teclas se aceptan exclusivamente con foco en Canvas.

Los fallos de GLB y Matcap permanecen aislados de las físicas y navegación. El avatar móvil reutiliza un clon del GLB en caché. Los datos observables del Canvas permiten probar el movimiento sin exponer objetos de Three/Rapier globales.

El formulario consume `/api/contact`. La función opcional Netlify mantiene claves y direcciones fuera de Vite, valida de nuevo y confirma únicamente una respuesta aceptada por el proveedor. Sin configuración el envío real permanece bloqueado. Ver `sprint-3-implementation.md` para el contrato y las limitaciones.
