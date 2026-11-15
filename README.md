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

El Sprint 1 prepara la bienvenida, el blockout y la exploración con cámara. Los modelos finales, contenido completo, físicas y publicación pertenecen a sprints posteriores.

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

La distribución estática equivalente está en `wireframes-netlify/`. La referencia indicada es https://portfolio-web-3d.netlify.app/; su fuente disponible es el commit `1edda299`. El prototipo y la aplicación React tienen estados de implementación distintos: la nueva navegación del atlas aún debe adaptarse al producto. La matriz de diferencias y dependencias está en la especificación v2.
