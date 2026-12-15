---
name: Kevin Abadia · Portafolio 3D
description: Portafolio web fullstack con exploración espacial 3D y lectura editorial cartográfica
colors:
  primary: "#193b36"
  primary-strong: "#102a26"
  primary-hover: "#2d5548"
  accent: "#b55e3d"
  accent-deep: "#983d2e"
  neutral-bg: "#f3f0e8"
  surface: "#faf8f1"
  surface-elevated: "#fdfcf7"
  surface-tint: "#e7ebdf"
  muted: "#465a4f"
  line: "#c7cfc2"
  line-strong: "#9fb0a2"
  zone-about: "#6a9e8d"
  zone-projects: "#738fba"
  zone-skills: "#d89477"
  zone-contact: "#d9ba71"
typography:
  display:
    fontFamily: '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "clamp(46px, 5.2vw, 84px)"
    fontWeight: 450
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  headline:
    fontFamily: '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "clamp(32px, 4.6vw, 56px)"
    fontWeight: 450
    lineHeight: 1.1
    letterSpacing: "-0.035em"
  title:
    fontFamily: '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontFamily: '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: 'ui-monospace, "Cascadia Code", "SFMono-Regular", Consolas, monospace'
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0.14em"
  editorial-italic:
    fontFamily: 'Georgia, "Iowan Old Style", "Times New Roman", serif'
    fontSize: "26px"
    fontWeight: 400
    lineHeight: 1.1
rounded:
  sm: "8px"
  md: "12px"
  lg: "20px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "12px"
  md: "20px"
  lg: "32px"
  xl: "56px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface-elevated}"
    rounded: "{rounded.sm}"
    padding: "14px 22px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    padding: "14px 20px"
  card-elevated:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: "24px"
  chip-filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.pill}"
    padding: "9px 16px"
---

# Design System: Kevin Abadia · Portafolio 3D

## Overview

**Creative North Star: "El Atlas Cartográfico"**

El sistema visual trata el portafolio como un cuaderno de arquitectura y cartografía botánica donde una maqueta tridimensional convive con una edición impresa sobre papel cálido. La lectura nunca compite con el espectáculo: el usuario percibe primero claridad editorial, jerarquía serena y rigor técnico, mientras que el mundo 3D aparece como una extensión táctil e ilustrada del mismo universo material.

La interfaz combina superficies de papel alabastro y pergamino con tinta pino profundo, filetes herbarios de 1px y numeración técnica en monoespaciada (`01`–`04`, `FIG. 01`). En la vista de exploración 3D, los paneles flotan como cristal esmerilado cálido (`backdrop-filter: blur(14px)`) sin perder la calidez mineral del papel. Se rechazan explícitamente los fondos oscuros neón genéricos de portafolios tech y el cromo saturado que oculta el contenido.

**Key Characteristics:**
- Papel cálido en capas (`#f3f0e8` a `#fdfcf7`) frente a tinta bosque profunda (`#193b36`).
- Contraste tipográfico entre sans geométrica limpia, acentos en serif cursiva editorial y metadatos cartográficos en monoespaciada.
- Navegación dual accesible: cada destino 3D tiene su equivalente HTML directo con foco visible de alto contraste.
- HUD espacial en vidrio cálido translúcido con identificadores cromáticos por zona.

## Colors

Paleta mineral y botánica inspirada en planos arquitectónicos sobre papel algodón y tinta verde bosque, acompañada de cuatro marcadores cartográficos para las zonas del mundo.

### Primary
- **Deep Forest Ink** (`#193b36`): Color principal de texto, encabezados, barra superior de bienvenida y botones primarios.
- **Midnight Pine** (`#102a26`): Tinta de máximo contraste para títulos destacados, énfasis en párrafos y estados activos.
- **Canopy Hover** (`#2d5548`): Estado hover de acciones primarias rellenas.

### Secondary
- **Terracotta Clay** (`#b55e3d`): Acento cálido para anillos de foco (`:focus-visible`), llamadas a la acción secundarias en insignias 3D y puntos de atención.
- **Fired Ochre** (`#983d2e`): Estado de error en formularios y bordes de validación (`aria-invalid="true"`).

### Tertiary
- **Zone 01 · Sage Verdigris** (`#6a9e8d`): Identificador cromático de la zona "Sobre mí".
- **Zone 02 · Slate Cobalt** (`#738fba`): Identificador cromático de la zona "Proyectos".
- **Zone 03 · Warm Terracotta** (`#d89477`): Identificador cromático de la zona "Habilidades".
- **Zone 04 · Ochre Gold** (`#d9ba71`): Identificador cromático de la zona "Contacto".

### Neutral
- **Warm Alabaster Paper** (`#f3f0e8`): Lienzo base del documento (`--bg`).
- **Cream Vellum** (`#faf8f1`): Superficie secundaria para botones neutros y cabeceras (`--surface`).
- **Bright Parchment** (`#fdfcf7`): Superficie elevada para tarjetas de proyectos, habilidades y formulario (`--surface-elevated`).
- **Sage Mist** (`#e7ebdf`): Tinte suave para etiquetas tecnológicas, mapas espaciales y estados activos de navegación (`--surface-tint`).
- **Lichen Slate** (`#465a4f`): Texto secundario, introducciones, notas al pie y numeración (`--muted`).
- **Botanical Rule** (`#c7cfc2`): Filetes divisores de sección y bordes de tarjeta en reposo (`--line`).
- **Herbarium Border** (`#9fb0a2`): Bordes reforzados en controles interactivos e inputs (`--line-strong`).

### Named Rules
**The Paper-And-Pine Rule.** La tinta pino (`#193b36`) sobre papel cálido (`#f3f0e8` / `#fdfcf7`) domina al menos el 85% de cualquier vista HTML; nunca se usa negro puro (`#000000`) ni blanco frío (`#ffffff`) como fondo de página.

**The Focus Beacon Rule.** El acento terracota (`#b55e3d`) se reserva como señal de foco (`3px solid` con `outline-offset: 4px`) y micro-indicadores de acción, nunca para rellenar grandes bloques de fondo.

## Typography

**Display Font:** `"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif` (con énfasis puntual en `Georgia, "Iowan Old Style", serif` cursiva)
**Body Font:** `"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif`
**Label/Mono Font:** `ui-monospace, "Cascadia Code", "SFMono-Regular", Consolas, monospace`

**Character:** Sobria, editorial y técnica. Los titulares amplios de peso medio-ligero (`450`) con tracking ajustado (`-0.04em`) dan aire arquitectónico, mientras que las cursivas en Georgia aportan calidez humana y las etiquetas monoespaciadas numeran las secciones como láminas de un atlas.

### Hierarchy
- **Display** (`450`, `clamp(46px, 5.2vw, 84px)`, `1.05` line-height, `-0.04em`): Titular principal de portada (`Welcome`), con palabras clave en `em` serif cursiva verde bosque (`#466e56`).
- **Headline** (`450`, `clamp(32px, 4.6vw, 56px)`, `1.1` line-height, `-0.035em`): Títulos `h1` de páginas interiores y vistas de contenido.
- **Title** (`600`, `22px`, `1.3` line-height, `-0.02em`): Encabezados `h2` de tarjetas de proyecto y secciones.
- **Body** (`400`, `16px`, `1.75` line-height, máx. `42ch` en hero y `72ch` en lectura): Párrafos descriptivos y narrativa de proyectos.
- **Label** (`500`–`600`, `10px`–`11px`, `0.1em`–`0.14em` letter-spacing, uppercase, `tabular-nums`): Eyebrows con filete horizontal, pies de figura (`FIG. 01`), índices de zona y metadatos.

### Named Rules
**The Cartographic Index Rule.** Todo listado estructural o tarjeta de zona se acompaña de numeración monoespaciada tabular (`01`–`04`) y etiquetas en mayúsculas con espaciado amplio (`0.1em`+).

## Layout

La portada (`.welcome`) utiliza un contenedor centrado de `max-width: 1520px` con márgenes laterales fluidos (`--welcome-gutter: clamp(0px, 5.6vw, 90px)`), cabecera a sangre con fondo `--ink`, hero en cuadrícula asimétrica de dos columnas (`1.02fr 0.98fr`, `gap: clamp(24px, 3vw, 56px)`, `min-height: 610px`) e índice inferior de 4 columnas iguales separadas por filetes verticales (`1px solid var(--line)`).

Las vistas interiores (`.content-page`) emplean un contenedor de lectura de `max-width: 1120px` (`padding: 0 36px 48px`), cuadrículas adaptables para proyectos (`repeat(auto-fit, minmax(min(100%, 330px), 1fr))`, `gap: 20px`) y habilidades (`minmax(min(100%, 260px), 1fr)`), y layouts de dos columnas asimétricas para detalle (`1.45fr 0.85fr`) y contacto (`0.85fr 1.15fr`). Puntos de quiebre principales en `1050px`, `820px` y `750px`.

## Elevation & Depth

El sistema combina estratificación tonal sobre papel con bordes definidos de `1px solid var(--line)` y sombras difusas teñidas con tinta pino (`rgba(25, 59, 54, ...)`), nunca grises neutros. Sobre el lienzo WebGL (`.experience`), la elevación cambia a paneles de vidrio cálido (`rgba(251, 249, 242, 0.74)` con `backdrop-filter: blur(14px) saturate(1.3)`) y borde luminoso interior.

### Shadow Vocabulary
- **Soft Ambient** (`box-shadow: 0 10px 28px -10px rgba(25, 59, 54, 0.14), 0 2px 6px -1px rgba(25, 59, 54, 0.06)`): Botones primarios, paneles HUD y bloques de metadatos (`--shadow-soft`).
- **Card Rest** (`box-shadow: 0 12px 32px -14px rgba(25, 59, 54, 0.16)`): Tarjetas de proyectos y contenedor del formulario de contacto (`--shadow-card`).
- **Glass HUD** (`box-shadow: 0 1px 0 rgba(255, 255, 255, 0.6) inset, 0 18px 40px -22px rgba(25, 59, 54, 0.45)`): Controles flotantes sobre la escena 3D (`--glass-shadow`).

### Named Rules
**The Pine-Tinted Shadow Rule.** Toda sombra proyectada usa exclusivamente `rgba(25, 59, 54, ...)` y se acompaña siempre de un borde explícito de `1px`; jamás se usan sombras negras puras ni tarjetas flotantes sin contorno.

## Shapes

Escala de radios contenida y arquitectónica: `8px` (`--radius-sm`) para botones, enlaces de navegación e inputs; `12px` (`--radius-md`) para tarjetas de proyecto, habilidades y paneles de metadatos; `20px` (`--radius-lg`) para el mapa espacial y la tarjeta de recorrido guiado; y `999px` (píldora) para chips de filtro, etiquetas de tecnología y marcadores flotantes del mundo 3D. Los divisores horizontales y verticales de `1px solid var(--line)` estructuran el ritmo entre secciones.

## Components

Componentes táctiles, sobrios y con áreas interactivas mínimas de `44px` para garantizar accesibilidad por teclado y puntero.

### Buttons
- **Shape:** Esquinas suavizadas de `8px` (`--radius-sm`) en vistas editoriales; píldora (`999px`) en controles flotantes del mundo 3D.
- **Primary (`.explore-button`, `.button-link`):** Fondo `#193b36` (`--ink`), texto `#fffdf5`, `min-height: 52px` en hero (`44px` estándar), `padding: 14px 22px`, peso `600`, sombra `--shadow-soft`.
- **Hover / Focus:** Elevación de `translateY(-2px)` con transición `0.22s cubic-bezier(0.16, 1, 0.3, 1)` y cambio de fondo a `#2d5548` (`--forest-hover`); foco visible con anillo terracota de `3px`.
- **Secondary (`.secondary-entry`, `.button-secondary`):** Fondo `#faf8f1` (`--surface`), borde `1px solid #9fb0a2` (`--line-strong`), texto `#193b36`; en hover cambia a fondo `#e7ebdf` (`--surface-tint`) y borde `#193b36`.

### Chips
- **Style (`.gallery-filters button`, `.tech-list li`):** Radio píldora (`999px`). Los filtros usan fondo `--surface`, borde `1px solid var(--line-strong)` y `padding: 9px 16px`; los tags técnicos usan fondo `--surface-tint` y fuente `--font-mono` a `11px`.
- **State:** El filtro seleccionado (`aria-pressed="true"`) invierte a fondo `--ink` (`#193b36`) y texto `#fffdf5`.

### Cards / Containers
- **Corner Style:** `12px` (`--radius-md`).
- **Background:** `#fdfcf7` (`--surface-elevated`).
- **Shadow Strategy:** `--shadow-card` en proyectos y formularios; elevación suave `translateY(-2px)` en hover.
- **Border:** `1px solid #c7cfc2` (`--line`), cambiando a `#9fb0a2` (`--line-strong`) en hover.
- **Internal Padding:** `24px` en tarjetas de proyecto y formularios; `20px` en tarjetas de habilidades.

### Inputs / Fields
- **Style:** Ancho completo, radio `8px` (`--radius-sm`), borde `1px solid #9fb0a2` (`--line-strong`), fondo `#fffdf7`, texto `#102a26` y `padding: 12px 14px`.
- **Focus:** `outline: 3px solid #b55e3d` con `outline-offset: 4px`.
- **Error:** Borde y mensaje `.field-error` en `#983d2e` (`--accent-deep`) cuando `aria-invalid="true"`.

### Navigation
- **Style:** En portada, barra superior de ancho completo en fondo `--ink` (`#193b36`) con firma en serif cursiva (`26px`), selector segmentado de modo (`Mundo 3D` / `Vista en lista`) y fila inferior de enlaces separados por borde `#6c8479`. En vistas interiores, cabecera `.site-header` (`min-height: 96px`) con borde inferior `--line` y enlaces con estado activo `aria-current="page"` sobre fondo `--surface-tint`.

### Spatial HUD & World Labels
- **Navegación 3D.** Los marcadores `.world-label` identifican cada parada con su número y color. «Secciones» reúne las cuatro zonas, el mapa y los enlaces directos a proyectos. «Vista en lista» permanece accesible junto a ese menú, incluso si falla WebGL.
- **Controles.** «Iniciar recorrido» es la acción principal. «Ajustes» agrupa cámara, luz, calidad, sonido, ayuda y opciones técnicas. El botón para restablecer la vista queda a su lado. Los paneles `.scene-panel` y la tarjeta `.tour-card` usan vidrio cálido (`--glass-strong`) y borde translúcido (`--glass-edge`).

## Do's and Don'ts

### Do:
- **Do** mantener los tokens de papel cálido (`--bg`, `--surface`, `--surface-elevated`) y tinta pino (`--ink`, `--ink-strong`) como base cromática de toda variante editorial.
- **Do** preservar áreas clicables de al menos `44px` de altura y el anillo `:focus-visible` terracota (`3px solid var(--accent)`).
- **Do** acompañar las secciones, figuras y zonas con etiquetas en `--font-mono` en mayúsculas y numeración tabular (`01`–`04`).

### Don't:
- **Don't** introducir proyectos, clientes, métricas o testimonios ficticios; mostrar únicamente evidencia real verificada o marcar como pendiente lo que aún no está publicado.
- **Don't** bloquear el acceso al contenido detrás de WebGL; toda vista o variante debe funcionar en el flujo HTML accesible.
- **Don't** reemplazar la paleta botánica y cartográfica por gradientes neón, modo oscuro cyberpunk o grises fríos genéricos.
