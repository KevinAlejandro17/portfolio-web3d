# Arquitectura · Sprint 1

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
