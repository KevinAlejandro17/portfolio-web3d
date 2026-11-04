# Kevin Abadia · Portafolio 3D

Cimientos de un portafolio espacial construido con React 19, Vite, TypeScript, Three.js, React Three Fiber y Drei.

## Desarrollo

Requiere Node.js 22.12 o posterior.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

`npm run typecheck` comprueba tipos. `npm run build` comprueba tipos y genera `dist/`.

## Estructura

El Sprint 2 incorpora modelos GLB originales, mapas PBR, Matcap y presets de iluminación. Ver `docs/assets-pipeline.md` para regenerarlos desde Blender y `docs/sprint-2-verification.md` para la evidencia. Los modelos se descargan al explorar; la bienvenida y la vista en lista permanecen independientes.

- `src/ui`: interfaz HTML accesible.
- `src/scene`: Canvas, cámara, entorno y geometrías independientes.
- `public/assets`: modelos y texturas futuros.
- `docs`: diseño y verificación de los criterios del sprint.

El Sprint 3 incorpora físicas locales con Rapier, avatar controlado por teclado, cámara de tercera persona, stands seleccionables y contenido HTML compartido con galería, filtros, perfil, habilidades y contacto. Ver `docs/sprint-3-implementation.md` y `docs/sprint-3-verification.md`. La integración de los PR y el envío real de contacto siguen pendientes; no se ha publicado un despliegue.

## Recorrido

La adaptación v2 añade navegación directa a Proyectos, Sobre mí, Contacto, Mapa y Vista en lista. Cada destino tiene una ruta hash enlazable y la lista funciona sin WebGL. Ver `docs/sprint-1-v2-implementation.md` para el alcance implementado y sus pruebas.

La bienvenida presenta el portafolio. “Explorar portafolio” carga el mundo sin recargar el documento; “Volver al inicio” permite salir en cualquier momento.

- Ratón: arrastrar para orbitar; rueda para zoom.
- Pantalla táctil: un dedo para orbitar; dos dedos para zoom.
- Teclado: enfocar el Canvas con Tab; flechas para orbitar; +/− para zoom; Inicio/Home para restaurar.
- “Restablecer vista” recupera el encuadre inicial. El centro permanece fijo en la plaza y la cámara se mantiene por encima del suelo.

Sin WebGL 2 o tras una interrupción gráfica, aparece un mensaje y se conserva el regreso al inicio.

## Verificación

```sh
npx playwright install chromium
npm test
```

En un entorno con Chromium preinstalado se puede usar `CHROMIUM_PATH=/usr/bin/chromium npm test`. Las pruebas arrancan el build de producción en el puerto 4173; el servidor de desarrollo es independiente. Las capturas y resultados temporales quedan en `work/` (ignorado por Git).

Ver `docs/verification.md` para los escenarios y límites de la revisión.

## Wireframes · versión 2

El diseño vigente se documenta en `docs/design-v2.md` y se revisa en `docs/wireframes.html`: nueve vistas con navegación, galería, detalle, contacto de demostración, perfil, lectura en lista y ficha móvil. Para abrir el atlas, sirve el repositorio por HTTP, por ejemplo con `python3 -m http.server 8000`, y visita `/docs/wireframes.html`.

La distribución estática equivalente está en `wireframes-netlify/`. La referencia indicada es https://portfolio-web-3d.netlify.app/; su fuente disponible es el commit `1edda299`. El prototipo y la aplicación React tienen estados de implementación distintos; las ramas de los sprints 1–3 implementan el recorrido y documentan sus criterios pendientes. La matriz de diferencias y dependencias está en la especificación v2.

## Interactividad y contacto · Sprint 3

En el selector de cámara, **Orbital** conserva arrastre, zoom y flechas con foco en Canvas. **Tercera persona** permite caminar con WASD/flechas y sigue al avatar. El movimiento respeta obstáculos y límites, no captura entradas en enlaces/formularios y se limpia al perder foco. Los modelos, el motor físico y su WASM se cargan desde el propio build al explorar; la lectura en lista sigue disponible sin WebGL.

El proyecto verificado es Portafolio espacial. La galería admite filtros Todos, Interfaces web y Experiencias 3D y conserva el filtro de sesión al regresar del detalle. Los datos editables viven en `src/content/portfolio.ts`.

El contacto ofrece GitHub y marca canales ausentes como pendientes. **Probar validación** nunca envía. **Enviar mensaje** requiere un servicio que confirme aceptación; no simula éxito. Hay un adaptador Netlify/Resend opcional en `netlify/functions/contact.mjs`, sin configurar ni desplegar. Requiere proveedor confirmado, destinatario, remitente autorizado y secretos exclusivamente del servidor. `npm run preview` no ejecuta esa función; las pruebas de contacto usan mocks explícitos y no acreditan entrega real.
