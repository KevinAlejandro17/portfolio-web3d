# Sprint 3 · Interactividad

Revisión: 4 de noviembre de 2026 (UTC).

## Base y alcance

Se consultaron las ramas remotas y los PR antes de editar. `main` seguía en `ebf5368`; los PR #2 (wireframes), #3 (adaptación v2) y #4 (activos) estaban abiertos y sin integrar. `feat/sprint-3-interactivity` parte de `feat/sprint-2-assets`, commit `80f21e74813476c3bb6721ce65c0050fddc833db`. El PR de Sprint 3 debe dirigirse a esa rama y depende de #4 → #3 → #2. No se fusionan ramas, publican despliegues ni modifican ciclos de sprint.

Jira se consultó con la cuenta institucional y el Sprint **9**, tablero 1. Nombre actual: **Sprint 3**; objetivo: navegación, físicas e interactividad; estado **future**, fechas 18/11/2026–02/12/2026. Contiene exactamente W3D-17, 18, 19, 20, 21, 33, 34 y 35, inicialmente Por hacer. Se leyeron sus descripciones completas y DoD. No se encontró `AGENTS.md` en la raíz del repositorio ni en sus directorios padre accesibles.

La referencia `https://portfolio-web-3d.netlify.app/` no se pudo abrir con el visor web. Se usaron `docs/design-v2.md`, el atlas y sus archivos HTML/CSS/JS, la documentación de Sprint 1 y el pipeline/evidencia de Sprint 2. Esta revisión no acredita el aspecto de ese despliegue.

## Entrega por tarea

| Jira | Implementación | Límite |
| --- | --- | --- |
| W3D-33 / TS-07 | `PhysicsWorld`, gravedad −9.81 m/s², paso fijo 1/60 s, cuerpo dinámico con cápsula/CCD, suelo, pedestales y plaza con colliders explícitos | La isla navegable es un rectángulo dentro de sus bordes redondeados; colliders conservadores de pedestales, no mallas cóncavas |
| W3D-34 / TS-08 | Un propietario de entradas con Set de teclas, keyup global, limpieza por blur de ventana/Canvas, visibilidad y desmontaje. Semántica de puntero compartida, sin selección al arrastrar | Movimiento solo con foco en Canvas, sin interceptar controles HTML, campos o combinaciones del navegador |
| W3D-35 / TS-09 | Datos tipados, fuentes documentadas y componentes compartidos de perfil, habilidades, proyectos, detalle y contacto. Títulos y contenido ausentes legibles; enlaces limitados a HTTPS | Solo un proyecto acreditado por el repositorio; no se presentan los ejemplos panel/agenda como trabajo real |
| W3D-17 / US-08 | WASD/flechas, velocidad 2.6 m/s normalizada en diagonal; Rapier integra en tiempo fijo; cámara con seguimiento suavizado mediante delta temporal | Tercera persona mira hacia el norte; órbita/zoom se utilizan cambiando al modo Orbital. En móvil se mantienen destinos HTML; no se inventa joystick táctil |
| W3D-18 / US-09 | Cuatro barreras físicas sin huecos en las esquinas; bordes visibles; obstáculos limitan el movimiento y permiten cambiar dirección | No hay salto ni escalado de plataformas |
| W3D-19 / US-10 | Raycasting en mallas originales, escala/anillo al señalar, cursor pointer y apertura del detalle; enlace HTML equivalente por teclado. Galería con Todos/Interfaces web/Experiencias 3D, cantidad anunciada y filtro conservado | Ambos stands decorativos representan el mismo proyecto verificado. El registro pertenece a web y 3D, de modo que ambos filtros muestran un resultado |
| W3D-20 / US-11 | Selección de las zonas y destinos HTML compartidos abre perfil/habilidades fuera del Canvas; foco en título/sección y lectura sin oclusión | La trayectoria ampliada, CV y niveles de experiencia siguen pendientes; solo se describen tecnologías comprobadas |
| W3D-21 / US-12 | GitHub configurado abre en otra pestaña; LinkedIn/correo pendientes. Formulario con validación cliente/servidor, carga, error, aceptación, timeout y prevención de duplicados. Demostración separada | **Envío real bloqueado**: sin destinatario, remitente verificado, proveedor confirmado ni secretos. Ningún mock acredita entrega real |

## Módulos y continuidad

`App` conserva sus rutas hash e importa `PortfolioCanvas` únicamente al explorar. Dentro del Canvas, `PhysicsWorld` se importa de forma diferida y solo se monta con WebGL disponible. `@react-three/rapier` 2.2.0 utiliza `@dimforge/rapier3d-compat` 0.19.2: su WASM está embebido en el paquete que construye Vite. No hay URL de CDN, decodificador remoto ni descarga de WASM en bienvenida/lista. Los chunks generados se sirven desde el mismo origen.

Se conservan los modelos originales del Sprint 2 y sus materiales, presets, precarga, caché y límites de error. El avatar visitante reutiliza un clon del GLB original a escala 0.4; la representación de la zona Sobre mí sigue disponible. Los colliders no dependen de la descarga del modelo. La cámara y el resto del mundo sobreviven a un GLB/Matcap fallido. La pérdida de contexto ofrece salida a lista y remontaje, con limpieza de entradas.

Los controles orbitales solo se montan en modo Orbital. En tercera persona hay un único controlador de cámara; el movimiento mantiene la velocidad vertical de Rapier y actualiza únicamente las componentes horizontales. Los atributos `data-avatar-position`, `data-camera-position` y `data-camera-mode` del Canvas permiten comprobar las coordenadas observadas sin añadir funciones mutables globales.

## Contacto pendiente

La investigación del repositorio no encontró backend, proveedor ni configuración de contacto previa. El correo de ejemplo del atlas no se reutiliza y las direcciones de cuentas de Jira no se asumen como canales públicos. Se solicitó al usuario destinatario y proveedor/endpoint mientras continuaba el trabajo.

Se prepara un adaptador **opcional**, sin activarlo: `netlify/functions/contact.mjs` y redirección `/api/contact` en `netlify.toml`. Si se elige Resend, necesita **RESEND_API_KEY**, **CONTACT_TO** y **CONTACT_FROM** como secretos/variables del servidor; el remitente debe estar autorizado por el proveedor. No se usan variables VITE para credenciales. Si se elige otro servicio se sustituye el adaptador manteniendo el contrato JSON.

Contrato: POST JSON `{ name, email, message }`, cabecera `Idempotency-Key` UUID. El servidor valida método, origen, formato, tamaños y campos. Sin configuración responde 503 y `accepted: false`. Solo un HTTP correcto del proveedor con identificador no vacío produce `{ accepted: true, id }`. El cliente exige ambos y confirma aceptación del servicio, distinguiéndola de entrega al buzón. Bloquea solicitudes simultáneas y conserva la clave al reintentar el mismo contenido durante el montaje; el proveedor aplica idempotencia. No se promete deduplicación entre sesiones o después del plazo del proveedor.

Vite preview sirve el frontend, no ejecuta funciones Netlify. Las pruebas de UI interceptan el endpoint y las pruebas del adaptador sustituyen fetch: acreditan estados y contrato, **no aceptación ni entrega real**. Falta confirmar proveedor/remitente/destinatario, configurar secretos, ejecutar en el hosting autorizado y verificar una entrega real. No se publica hosting para efectuar esa prueba.

Referencias técnicas del adaptador: [Netlify Functions API](https://docs.netlify.com/build/functions/api/) y [Resend Send Email](https://resend.com/docs/api-reference/emails/send-email).

## Integración y Jira

Las ocho tareas tienen commits identificables y deben mantenerse En revisión mientras su PR no esté integrado. W3D-21 conserva además el criterio de envío real bloqueado y sin verificar. No cambia responsable, estimación ni asignación de sprint. La DoD de Jira exige integrar el PR en main/develop; esta entrega no cumple todavía esa parte y no marca ninguna tarea Finalizado.

La evidencia y los comandos de validación se registran en `docs/sprint-3-verification.md`.
