# Activos 3D · pipeline del Sprint 2

Los modelos y texturas son locales y reproducibles. Fuente: `scripts/export-assets.py`, ejecutada con Blender 4.3.2. No se usan mallas o imágenes descargadas ni servicios de renderizado. La representación del desarrollador es una figura estilizada con iniciales KA, sin pretender semejanza física.

## Reproducir y validar

Con Blender disponible en PATH, desde la raíz del repositorio:

```sh
npm ci
npm run assets:export
npm install --prefix work/validation-tools --cache work/npm-cache --no-audit --no-fund gltf-validator@2.0.0-dev.3.10
npm run assets:validate
npm run build
CHROMIUM_PATH=/usr/bin/chromium npm test
```

En otros equipos, instalar Chromium con Playwright y omitir `CHROMIUM_PATH`, o indicar su ejecutable. El informe técnico de validación queda en `work/asset-validation.json`. Los GLB se pueden importar directamente en Blender para revisar y modificar sus mallas; el script conserva su fuente reproducible sin necesidad de un archivo `.blend` opaco.

## Preparación en Blender

1. Usar escala métrica, una unidad por metro. Mantener el origen del conjunto en el centro de su base y el punto más bajo en Z=0. Aplicar rotación y escala.
2. Trabajar con Z arriba y frente −Y en Blender; exportar con Y arriba. El GLB resultante usa Y arriba y frente +Z. Las posiciones globales de las zonas se conservan en `src/scene/world.ts`.
3. Mantener cada activo dentro de su plataforma: ancho ≤3.6 m, profundidad ≤3.4 m y altura ≤3 m. El validador comprueba los límites después de aplicar las transformaciones de nodos del GLB.
4. Nombrar las mallas por su función. Crear biseles pequeños y UVs; exportar normales y tangentes en superficies con mapas normales. No incluir cámaras, luces, animaciones ni esqueletos en estos activos estáticos.
5. Exportar GLB con geometría y mapas embebidos. El paso posterior retira UVs/tangentes que no usan los materiales y compacta los buffers sin alterar la geometría. Las tangentes solo se conservan donde hay mapas normales.
6. Registrar tamaño, triángulos y hash en `public/assets/manifest.json`; ejecutar el validador Khronos y revisar la carga, el encuadre y las sombras en el navegador antes de integrar.

Presupuesto inicial: menos de 200 KiB y 4.000 triángulos por activo. La optimización avanzada sigue en Sprint 4. Los tamaños finales se encuentran en el manifiesto y la tabla de verificación del sprint.

## Materiales y mapas

`Stone_PBR` emplea color, normal, rugosidad, metalicidad y oclusión procedurales de 64×64. El color usa sRGB; los mapas de datos se generan como Non-Color. Blender empaqueta rugosidad/metallicidad y oclusión según glTF; el script de validación exige referencias a los cuatro tipos de textura correspondientes. Las otras superficies usan factores PBR sólidos adecuados a su función.

La escultura de habilidades cambia únicamente el material `Accent_Matcap` por un `MeshMatcapMaterial` con `copper-matcap.png` de 128×128. El resto de sus materiales se conserva. El material de reemplazo es propiedad de la instancia y se libera al desmontar; geometrías y texturas GLTF se conservan en la caché compartida del cargador.

## Carga y compresión

`assets.ts` centraliza rutas, zonas e identificadores. `SceneAssets` usa `useGLTF` de Drei con precarga al explorar, caché compartida y clones por instancia. Bienvenida y lista no descargan los GLB. Cada activo tiene Suspense y un límite de error propio: una descarga fallida mantiene el resto del mundo y permite reintentar limpiando solo las entradas fallidas de caché.

Los GLB entregados no requieren compresión Draco ni Meshopt. Meshopt está habilitado con el decodificador incluido en el bundle. Draco está deshabilitado expresamente para evitar la descarga automática de un decodificador externo. Si se añaden archivos Draco, se debe distribuir primero un decodificador local compatible y pasar su ruta explícita a `useGLTF` y a la precarga. No se afirma haber validado archivos Draco o Meshopt comprimidos en esta entrega; los archivos previstos son los del manifiesto.

## Iluminación

`lighting.ts` define los presets `daylight` y `evening`: luz ambiental, hemisferio, sol, acentos, área y resolución de sombras. Se aplican con `<SceneEnvironment preset="daylight" />`; cambiar un preset no requiere editar los modelos. Los GLB no contienen luces.

La configuración por defecto conserva el cielo procedural, añade dos luces de acento y usa una luz direccional con sombras de 1024×1024, volumen ±12 m y normalBias=0.04. Las mallas cargadas proyectan y reciben sombras; plataformas, isla y suelo reciben sombras. Los presets alternativos son configuración disponible; la revisión visual de esta entrega corresponde al preset daylight.
