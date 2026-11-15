# Especificación de interfaz · versión 2

Fecha: 23 de octubre de 2026. Tarea de diseño: [W3D-28](https://correounivalle-team-r83kwc9c.atlassian.net/browse/W3D-28).

Referencia indicada: <https://portfolio-web-3d.netlify.app/>. Fuente disponible: [commit 1edda299](https://github.com/KevinAlejandro17/portfolio-web3d/commit/1edda299f69a03851bf3d1f14bbe774dcb80a378), preparado para Netlify en `wireframes-netlify/`. El acceso directo al sitio no estuvo disponible durante esta revisión; la comparación se basa en ese código, no en una comprobación del despliegue en vivo.

Esta versión sustituye los tres bocetos estáticos de la especificación inicial por el atlas interactivo de nueve vistas. El prototipo documenta el comportamiento previsto. La aplicación React integrada en `main` conserva la implementación del Sprint 1; las interacciones del atlas no acreditan su implementación en la aplicación.

## Vistas y comportamiento

| Vista | Ruta del prototipo | Criterios de revisión |
| --- | --- | --- |
| Bienvenida | `#bienvenida` | Presentación y maqueta; acción principal «Explorar portafolio»; «Ir a proyectos»; navegación a Proyectos, Sobre mí, Contacto y Vista en lista; accesos a las cuatro zonas. |
| Exploración | `#exploracion` | Mundo con cuatro destinos seleccionables; acceso al mapa; restablecer vista; ayuda de cámara desplegable; navegación HTML equivalente. El esquema SVG no ejecuta cámara 3D. |
| Mapa espacial | `#mapa` | Cuatro zonas, plaza central y entrada por el sur; acceso directo a cualquier zona; recorrido sugerido sin orden obligatorio; coordenadas en un desplegable. |
| Galería | `#galeria` | Tarjetas con propósito y tecnologías; filtros Todos, Interfaces web y Experiencias 3D; cantidad de resultados; acceso al caso; tarjetas apiladas en móvil. |
| Detalle | `#detalle/{id}` | Proyecto identificado en la ruta; contexto, participación, decisiones, resultado y tecnologías; regreso a la galería conservando el filtro de la sesión; acceso a Contacto. |
| Contacto | `#contacto` | Copia del correo de ejemplo y alternativa manual si falla; validación de nombre, correo y mensaje; confirmación explícita de simulación; perfiles pendientes deshabilitados. |
| Sobre mí | `#sobre-mi` | Presentación y forma de trabajar; accesos a proyectos y lista; texto propuesto identificado; CV pendiente deshabilitado. |
| Portafolio en lista | `#lista` | Perfil, proyectos, habilidades y contacto sin escena 3D; secciones enlazables con `#lista/perfil`, `#lista/proyectos`, `#lista/habilidades` y `#lista/contacto`; mismo detalle de proyecto. |
| Móvil con ficha abierta | `#movil` | Zona Proyectos seleccionada; ficha bajo el mundo; cierre y reapertura explícitos; detalle en pantalla de lectura; navegación a las cuatro zonas y acceso a la lista. |

Las rutas son identificadores del prototipo. No prescriben una librería de enrutamiento ni implican que ya existan en React. Los identificadores de ejemplo de proyecto son `portafolio`, `panel` y `agenda`.

## Recorridos que deben poder revisarse

1. Bienvenida → Explorar portafolio → Proyectos → Detalle → Contacto.
2. Bienvenida → Ir a proyectos → filtrar → abrir un caso → volver conservando el filtro.
3. Desde cualquier vista con cabecera → Vista en lista → Habilidades o cualquier otra sección.
4. Mundo → Mapa → cualquiera de las cuatro zonas, sin completar un recorrido obligatorio.
5. Móvil → cerrar ficha de Proyectos → volver a abrir → consultar detalle.
6. Contacto → campos incompletos o correo inválido → mensaje y foco en el campo; datos válidos → confirmación de simulación.

## Composición y acceso

Se conserva la composición editorial clara, los tonos verde, azul, melocotón y amarillo de las zonas y la maqueta geométrica. La bienvenida y los contenidos pasan a una columna en móvil. El atlas permite revisar cada vista en escritorio y móvil; la vista de ficha móvil fuerza el ancho móvil. El diseño utiliza texto, enlaces y botones con foco visible, títulos enfocados al navegar y estados anunciados para filtros y formulario.

La navegación no debe exigir orbitar ni arrastrar. En la aplicación futura, la vista en lista debe poder abrirse aunque WebGL no esté disponible o se interrumpa. El prototipo permite revisar esa lectura sin WebGL; no simula por sí mismo un fallo gráfico de React.

## Mapa y cámara conservados

| Zona | Posición x, z | Orientación |
| --- | --- | --- |
| Sobre mí | −3.3, −2.5 | Noroeste |
| Proyectos | 3.1, −2.5 | Noreste |
| Habilidades | −3.3, 2.7 | Suroeste |
| Contacto | 3.1, 2.7 | Sureste |

Cámara inicial: `(12, 11, 15)`; objetivo: `(0, 0.6, 0)`. En la aplicación existente se conservan órbita sin pan, distancia de 16–38 unidades y ángulo polar de 0.35–1.2 radianes. Ratón: arrastrar y rueda; táctil: un dedo y dos dedos para zoom; teclado con foco en el Canvas: flechas, +/− y Home. La nueva ayuda se presenta en un desplegable.

## Datos y límites del prototipo

Los tres proyectos y los textos ampliados son ejemplos. `kevin@example.com` es un correo de prueba. Demo, repositorio, perfiles y CV pendientes no tienen destinos ficticios. El formulario valida en el navegador y no envía mensajes. Conectar contenido real, canales profesionales y un envío real requiere implementación y verificación propias; el atlas no acredita esas entregas.

## Ajuste de las tareas ya desarrolladas

El PR #1 y el commit de integración `ebf5368` conservan la evidencia de la entrega anterior. Los nuevos criterios se registran como cambio de alcance; las pruebas anteriores no validan automáticamente la versión 2. No se alteran estimaciones, responsables ni asignación de sprint en esta revisión.

| Jira | Entrega anterior que se conserva | Diferencia frente a v2 | Estado aplicable al ajuste |
| --- | --- | --- | --- |
| W3D-27 / TS-01 | React 19, Vite, TypeScript, Three.js, R3F y Drei; separación de carpetas | La base técnica sigue siendo válida; la nueva navegación no exige sustituir el stack. | Finalizado |
| W3D-28 / TS-02 | Tres bocetos estáticos integrados | Sustituir por las nueve vistas, recorridos, estados móviles y especificación trazable; integrar el cambio mediante PR. | En revisión cuando el PR esté disponible |
| W3D-10 / US-01 | Bienvenida adaptable y entrada/salida sin recarga | Añadir cabecera de navegación, «Ir a proyectos», «Vista en lista» y accesos accionables de zona; conservar entrada sin recarga. | Por hacer para la adaptación |
| W3D-11 / US-02 | Cielo, suelo, blockout y etiquetas; recuperación gráfica | Hacer accesibles los destinos desde mundo y mapa; ofrecer lectura en lista al fallar WebGL; conservar la escena adaptable. | Por hacer para la adaptación |
| W3D-12 / US-03 | Órbita, zoom, teclado, límites y restauración | Presentar ayuda desplegable; permitir usar destinos HTML sin manipular la cámara; conservar controles, foco y límites. | Por hacer para la adaptación |
| W3D-29 / TS-03 | Canvas, cámara, entorno y primitivas modulares | Preparar una navegación HTML independiente del Canvas y entradas compartidas para mundo, mapa y lista; aislar los fallos gráficos del contenido. | Por hacer para la adaptación |

Las pantallas de contenido completo corresponden a trabajo ya planificado: W3D-19 (galería/detalle e interacción), W3D-20 (perfil/habilidades), W3D-21 (contacto), W3D-35 (datos y componentes) y W3D-23 (comprobación móvil). Esta revisión enlaza esas dependencias; no declara terminado su desarrollo ni duplica sus entregables en Sprint 1. Los accesos nuevos de Sprint 1 se completan cuando exista un destino HTML utilizable; su implementación se coordina con esas tareas.

## Revisión y entrega

Servir el repositorio por HTTP y abrir `docs/wireframes.html`. La copia de distribución está en `wireframes-netlify/index.html`; ambos atlas deben presentar las mismas vistas, estilos, scripts y notas. El documento de verificación registra los resultados observados por separado de los criterios pendientes de la aplicación.
