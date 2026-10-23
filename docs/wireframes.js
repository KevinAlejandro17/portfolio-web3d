"use strict";

(() => {
  const VIEWS = [
    { id: "bienvenida", title: "Bienvenida", group: "Entrada y orientación", description: "La entrada conserva la composición del portafolio: presentación, maqueta y una acción principal.", notes: ["Alterna escritorio y móvil: el contenido se reorganiza a tamaño real.", "Explorar abre el mundo; el acceso secundario lleva directamente a los proyectos."] },
    { id: "exploracion", title: "Exploración", group: "Entrada y orientación", description: "Vista general del mundo con destinos visibles y navegación equivalente fuera de la escena.", notes: ["Selecciona una zona para consultar su contenido sin buscarla con la cámara.", "La ayuda es desplegable. El esquema representa la cámara; no simula gestos 3D."] },
    { id: "mapa", title: "Mapa espacial", group: "Entrada y orientación", description: "Las cuatro zonas mantienen las posiciones del blockout actual y una plaza que sirve de referencia.", notes: ["Los nombres y colores coinciden con el resto del recorrido.", "Los datos de posición quedan en un desplegable, separados de la orientación del visitante."] },
    { id: "galeria", title: "Galería de proyectos", group: "Contenido", description: "Una selección escaneable: esquema de pantalla, propósito y tecnologías antes de abrir el caso.", notes: ["Prueba los filtros y abre cualquiera de los tres proyectos de ejemplo.", "Las tarjetas se apilan en móvil; las acciones conservan su texto y orden."] },
    { id: "detalle", title: "Detalle de proyecto", group: "Contenido", description: "Un caso de trabajo con contexto, participación, decisiones y resultado. El proyecto abierto se conserva en el enlace.", notes: ["Volver a proyectos recupera el filtro aplicado durante esta sesión.", "Los destinos externos están marcados como pendientes, sin enlaces ficticios."] },
    { id: "contacto", title: "Contacto", group: "Contenido", description: "Dos caminos claros: copiar el correo de ejemplo o probar un formulario de demostración.", notes: ["El formulario valida los campos y muestra una confirmación de simulación; no envía mensajes.", "Correo, perfiles y CV necesitan datos definitivos antes de conectar el portafolio real."] },
    { id: "sobre-mi", title: "Sobre mí", group: "Contenido", description: "Presentación breve con especialidad, forma de trabajar y conexiones hacia los proyectos.", notes: ["El texto ampliado es una propuesta editorial, identificada como contenido de ejemplo.", "El CV permanece deshabilitado hasta disponer del archivo real."] },
    { id: "lista", title: "Portafolio en lista", group: "Otra forma de explorar", description: "El mismo contenido en lectura lineal: perfil, proyectos, habilidades y contacto, sin escena 3D.", notes: ["Los accesos superiores saltan a cada sección y los proyectos abren el mismo detalle.", "Esta propuesta también puede servir como alternativa ante una carga gráfica fallida."] },
    { id: "movil", title: "Móvil · ficha abierta", group: "Otra forma de explorar", description: "La zona Proyectos está seleccionada y su ficha se abre debajo del mundo, conservando la orientación.", notes: ["Cierra y vuelve a abrir la ficha; el detalle se consulta en una pantalla de lectura completa.", "La ficha tiene un botón explícito de cierre y no depende de arrastrar para funcionar."] },
  ];

  const PROJECTS = [
    { id: "portafolio", title: "Portafolio espacial", category: "3d", categoryLabel: "Experiencia 3D", summary: "Un mundo navegable para presentar trabajo, habilidades y formas de contacto.", tech: ["React", "TypeScript", "Three.js"], role: "Interfaz y experiencia 3D", context: "Presentar un perfil profesional a través de cuatro zonas, con una alternativa de lectura directa.", approach: "Separar la interfaz HTML de la escena y mantener accesos claros al contenido desde cualquier punto del recorrido.", result: "El visitante puede pasar de una vista general a un proyecto y después al contacto. Este wireframe permite revisar ese recorrido antes de conectar el contenido definitivo." },
    { id: "panel", title: "Panel de operaciones", category: "interfaz", categoryLabel: "Interfaz web", summary: "Una propuesta de interfaz para consultar registros y entender su estado.", tech: ["Tablas", "Filtros", "Estados"], role: "Diseño de interfaz · ejemplo", context: "Ejemplo de una herramienta que reúne registros, estados y acciones frecuentes en una sola pantalla.", approach: "Priorizar la búsqueda, agrupar los datos relacionados y mantener las acciones junto al registro al que pertenecen.", result: "La propuesta permite revisar jerarquía y lectura de información. No representa un producto entregado ni resultados medidos." },
    { id: "agenda", title: "Agenda de trabajo", category: "interfaz", categoryLabel: "Interfaz web", summary: "Una propuesta para organizar tareas y consultar una semana de trabajo.", tech: ["Calendario", "Tareas", "Navegación"], role: "Diseño de interacción · ejemplo", context: "Ejemplo de una agenda que relaciona la planificación semanal con una lista de tareas.", approach: "Conservar el contexto temporal y ofrecer una lectura en lista para los espacios de menor tamaño.", result: "La estructura permite comparar la vista semanal y el detalle de una tarea. El contenido es ilustrativo y no acredita resultados de un proyecto real." },
  ];

  const parseRoute = (hash) => {
    const [candidate, detail] = hash.replace(/^#/, "").split("/");
    return { view: VIEWS.some((item) => item.id === candidate) ? candidate : "bienvenida", detail: detail || "" };
  };

  if (document.body.dataset.app === "viewer") {
    const index = document.getElementById("view-index");
    const frame = document.getElementById("preview");
    const stage = document.getElementById("stage");
    let selectedSize = "desktop";
    for (const group of [...new Set(VIEWS.map((view) => view.group))]) {
      const section = document.createElement("div");
      section.className = "nav-group";
      section.innerHTML = `<p>${group}</p>` + VIEWS.map((view, position) => view.group === group ? `<a class="view-link" href="#${view.id}"><span>${String(position + 1).padStart(2, "0")}</span>${view.title}</a>` : "").join("");
      index.append(section);
    }
    function updateSize() {
      const isMobileView = parseRoute(location.hash).view === "movil";
      if (isMobileView) selectedSize = "mobile";
      const size = isMobileView ? "mobile" : selectedSize;
      stage.dataset.size = size;
      document.querySelectorAll("button[data-size]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.size === size));
        button.disabled = isMobileView && button.dataset.size === "desktop";
      });
      document.getElementById("frame-size").textContent = size === "mobile" ? "390 px máx. · Móvil" : "Ancho adaptable";
    }
    function updateView(send = true) {
      const route = parseRoute(location.hash);
      const position = VIEWS.findIndex((view) => view.id === route.view);
      const view = VIEWS[position];
      index.querySelectorAll("a").forEach((link) => {
        if (link.hash === `#${view.id}`) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
      document.getElementById("view-number").textContent = String(position + 1).padStart(2, "0");
      document.getElementById("view-title").textContent = view.title;
      document.getElementById("position").textContent = `${position + 1} de ${VIEWS.length}`;
      document.getElementById("view-description").textContent = view.description;
      document.getElementById("view-notes").innerHTML = view.notes.map((note) => `<li>${note}</li>`).join("");
      document.getElementById("previous-view").disabled = position === 0;
      document.getElementById("next-view").disabled = position === VIEWS.length - 1;
      frame.title = `Wireframe: ${view.title}`;
      document.title = `${view.title} · Atlas de wireframes`;
      updateSize();
      if (send) frame.contentWindow.postMessage({ source: "wireframe-atlas", hash: `#${route.view}${route.detail ? `/${route.detail}` : ""}` }, location.origin);
    }
    window.addEventListener("hashchange", () => updateView());
    document.querySelector(".skip-link").addEventListener("click", (event) => {
      event.preventDefault();
      document.getElementById("workspace").focus();
    });
    frame.addEventListener("load", () => updateView());
    window.addEventListener("message", (event) => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.source !== "wireframe-preview") return;
      if (event.data.hash && event.data.hash !== location.hash) location.hash = event.data.hash;
      if (Number.isFinite(event.data.height)) frame.style.height = `${Math.max(420, Math.min(7000, event.data.height))}px`;
    });
    document.querySelectorAll("button[data-size]").forEach((button) => button.addEventListener("click", () => { selectedSize = button.dataset.size; updateSize(); }));
    document.getElementById("previous-view").addEventListener("click", () => { const current = VIEWS.findIndex((view) => view.id === parseRoute(location.hash).view); if (current > 0) location.hash = VIEWS[current - 1].id; });
    document.getElementById("next-view").addEventListener("click", () => { const current = VIEWS.findIndex((view) => view.id === parseRoute(location.hash).view); if (current < VIEWS.length - 1) location.hash = VIEWS[current + 1].id; });
    updateView(false);
    return;
  }

  const screen = document.getElementById("screen");
  let galleryFilter = "todas";
  let sheetOpen = true;
  let lastRenderedView = "";
  const zoneColors = ["#dbe8de", "#dee5ef", "#f0dfd3", "#eee4c8"];
  const tags = (items) => `<div class="tag-row">${items.map((item) => `<span class="pill">${item}</span>`).join("")}</div>`;
  const header = (view) => `<header class="site-header"><a class="site-brand" href="#bienvenida"><span class="brand-mark">ka</span>Kevin Abadia</a><nav class="site-nav" aria-label="Navegación del portafolio">${[["galeria", "Proyectos"], ["sobre-mi", "Sobre mí"], ["contacto", "Contacto"]].map(([id, title]) => `<a href="#${id}"${id === view ? ' aria-current="page"' : ""}>${title}</a>`).join("")}<a href="#lista"${view === "lista" ? ' aria-current="page"' : ""}>Vista en lista</a></nav></header>`;
  const footer = () => `<footer class="screen-footer"><span>Kevin Abadia · Portafolio</span><a href="#exploracion">Volver al mundo</a><a href="#contacto">Hablemos de tu proyecto</a></footer>`;
  const heading = (title, description) => `<div class="screen-heading"><h1 tabindex="-1">${title}</h1><p>${description}</p></div>`;
  const worldSvg = () => `<svg class="world-diagram" viewBox="0 0 540 300" role="img" aria-label="Maqueta geométrica del mundo con cuatro zonas alrededor de una plaza"><g stroke="#78917c" stroke-width="1.5" stroke-linejoin="round"><path d="M46 154 270 28 494 154 270 280Z" fill="#edf0e5"/><path d="M46 154v12l224 126 224-126v-12L270 280Z" fill="#d2dccb"/><path d="M270 28v252M46 154h448" fill="none" stroke-dasharray="4 6"/><path d="m236 154 34-20 34 20-34 20Z" fill="#c6d5c2"/><path d="m150 132 44-25 44 25-44 25Z" fill="${zoneColors[0]}"/><path d="m302 118 44-25 44 25-44 25Z" fill="${zoneColors[1]}"/><path d="m152 198 44-25 44 25-44 25Z" fill="${zoneColors[2]}"/><path d="m300 205 44-25 44 25-44 25Z" fill="${zoneColors[3]}"/><path d="M174 120V75l20-12 20 12v45l-20 12Z" fill="#dbe8de"/><path d="m326 106 20-12 20 12V62l-20-12-20 12Z" fill="#dee5ef"/><path d="m176 187 20-12 20 12v-30l-20-12-20 12Z" fill="#f0dfd3"/><path d="m324 193 20-12 20 12v-35l-20-12-20 12Z" fill="#eee4c8"/></g></svg>`;
  const world = () => {
    const isMobile = parseRoute(location.hash).view === "movil";
    return `<div class="world-canvas">${worldSvg()}<a class="zone-label about" href="#sobre-mi"><span class="zone-swatch" style="background:${zoneColors[0]}"></span>Sobre mí</a><a class="zone-label projects" href="${isMobile ? "#movil" : "#galeria"}"${isMobile ? ' data-action="open-sheet"' : ""}><span class="zone-swatch" style="background:${zoneColors[1]}"></span>Proyectos</a><a class="zone-label skills" href="#lista/habilidades"><span class="zone-swatch" style="background:${zoneColors[2]}"></span>Habilidades</a><a class="zone-label contact" href="#contacto"><span class="zone-swatch" style="background:${zoneColors[3]}"></span>Contacto</a></div>`;
  };
  const graphic = (id) => {
    if (id === "portafolio") return worldSvg();
    if (id === "panel") return `<svg viewBox="0 0 320 210" role="img" aria-label="Esquema de un panel con navegación, filtros y tabla de registros"><g stroke="#8da18c" stroke-width="1.5"><rect x="12" y="12" width="296" height="186" rx="5" fill="#fafbf6"/><path d="M12 44h296M68 44v154" fill="none"/><path d="M26 65h26M26 84h26M26 103h26"/><rect x="84" y="60" width="126" height="24" rx="3" fill="#e4ebdf"/><rect x="220" y="60" width="70" height="24" rx="3" fill="#dbe8de"/><path d="M84 103h206M84 128h206M84 153h206M84 178h206M198 103v75"/><path d="M98 116h65M98 141h80M98 166h58"/><rect x="217" y="110" width="48" height="12" rx="3" fill="#dbe8de"/><rect x="217" y="135" width="48" height="12" rx="3" fill="#eee4c8"/><rect x="217" y="160" width="48" height="12" rx="3" fill="#dbe8de"/></g></svg>`;
    return `<svg viewBox="0 0 320 210" role="img" aria-label="Esquema de una agenda semanal con tareas distribuidas en cinco días"><g stroke="#8da18c" stroke-width="1.5"><rect x="12" y="12" width="296" height="186" rx="5" fill="#fafbf6"/><path d="M12 48h296M72 48v150M131 48v150M190 48v150M249 48v150M12 96h296M12 146h296" fill="none"/><rect x="22" y="66" width="40" height="20" rx="3" fill="#dee5ef"/><rect x="82" y="107" width="40" height="30" rx="3" fill="#dbe8de"/><rect x="141" y="65" width="40" height="50" rx="3" fill="#eee4c8"/><rect x="200" y="155" width="40" height="30" rx="3" fill="#f0dfd3"/><rect x="259" y="106" width="39" height="30" rx="3" fill="#dee5ef"/><path d="M26 30h90M242 30h50"/></g></svg>`;
  };
  const visual = (id) => `<div class="project-visual">${graphic(id)}</div>`;
  const projectCard = (project) => `<article class="project-card">${visual(project.id)}${tags([project.categoryLabel])}<h2>${project.title}</h2><p>${project.summary}</p>${tags(project.tech)}<a class="text-link" href="#detalle/${project.id}">Ver proyecto</a></article>`;

  function welcome() {
    return `${header("bienvenida")}<section class="welcome-layout"><div class="welcome-copy"><h1 tabindex="-1">Ideas que toman otra dimensión.</h1><p>Soy <strong>Kevin Abadia.</strong> Bienvenido a mi portafolio: un pequeño mundo para explorar mi trabajo, mis habilidades y lo que viene.</p><div class="actions"><a class="button" href="#exploracion">Explorar portafolio</a><a class="text-link" href="#galeria">Ir a proyectos</a></div></div><figure class="world-figure">${worldSvg()}<figcaption>Un mundo. Cuatro formas de conocerme.</figcaption></figure></section><nav class="zone-index" aria-label="Zonas del mundo">${[["sobre-mi", "Sobre mí"], ["galeria", "Proyectos"], ["lista/habilidades", "Habilidades"], ["contacto", "Contacto"]].map(([id, title], i) => `<a href="#${id}"><span class="zone-swatch" style="background:${zoneColors[i]}"></span>${title}</a>`).join("")}</nav>${footer()}`;
  }
  function exploration() {
    return `${header("exploracion")}${heading("El mundo de Kevin.", "Elige una zona para conocer lo que hay dentro.")}<section class="world-screen"><div class="world-top"><div><h2>Vista general</h2><p>Las cuatro zonas, desde la plaza.</p></div><a class="text-link" href="#mapa">Ver mapa</a></div>${world()}<div class="world-bottom"><span>Selecciona un nombre para entrar.</span><button class="button secondary" type="button" data-action="reset">Restablecer vista</button></div></section><p class="sample-note" id="world-status" aria-live="polite">Maqueta de orientación. La órbita se implementa en la experiencia 3D.</p><details class="control-help"><summary>Controles previstos de la cámara</summary><p>Ratón: arrastrar para orbitar y rueda para acercar. Táctil: un dedo para orbitar y dos para zoom. Teclado: flechas para orbitar, +/− para zoom e Inicio para restaurar. Los enlaces a las zonas ofrecen una alternativa directa.</p></details>${footer()}`;
  }
  function map() {
    return `${header("mapa")}${heading("Un mundo con cuatro paradas.", "La plaza central orienta el recorrido. Puedes entrar directamente a cualquier zona.")}<div class="map-layout"><div class="map-plan"><a class="map-zone map-about" href="#sobre-mi">Sobre mí<span>Noroeste</span></a><a class="map-zone map-projects" href="#galeria">Proyectos<span>Noreste</span></a><div class="map-plaza">Plaza central · punto de referencia</div><a class="map-zone map-skills" href="#lista/habilidades">Habilidades<span>Suroeste</span></a><a class="map-zone map-contact" href="#contacto">Contacto<span>Sureste</span></a><div class="map-plaza">Entrada desde el sur</div></div><aside class="map-legend"><h2>Un recorrido posible</h2><ol><li>Conoce el perfil</li><li>Explora el trabajo</li><li>Consulta las habilidades</li><li>Abre una conversación</li></ol><p>El orden es una sugerencia. Todas las zonas tienen acceso directo.</p><a class="text-link" href="#exploracion">Volver a la vista general</a></aside></div><details class="spatial-data"><summary>Datos espaciales del blockout</summary><dl><dt>Sobre mí</dt><dd>x = −3.3 · z = −2.5</dd><dt>Proyectos</dt><dd>x = 3.1 · z = −2.5</dd><dt>Habilidades</dt><dd>x = −3.3 · z = 2.7</dd><dt>Contacto</dt><dd>x = 3.1 · z = 2.7</dd><dt>Cámara inicial</dt><dd>(12, 11, 15)</dd></dl></details>${footer()}`;
  }
  function gallery() {
    const projects = PROJECTS.filter((project) => galleryFilter === "todas" || project.category === galleryFilter);
    return `${header("galeria")}${heading("Ideas puestas en práctica.", "Una selección de proyectos para conocer el contexto, las decisiones y el trabajo detrás de cada uno.")}<div class="filters" role="group" aria-label="Filtrar proyectos">${[["todas", "Todos"], ["interfaz", "Interfaces web"], ["3d", "Experiencias 3D"]].map(([filter, label]) => `<button class="filter-button" type="button" data-filter="${filter}" aria-pressed="${galleryFilter === filter}">${label}</button>`).join("")}</div><p class="gallery-status" role="status">${projects.length} ${projects.length === 1 ? "proyecto" : "proyectos"} · Contenido de ejemplo para revisar la estructura</p><div class="project-grid">${projects.map(projectCard).join("")}</div>${footer()}`;
  }
  function detail(id) {
    const project = PROJECTS.find((item) => item.id === id) || PROJECTS[0];
    return `${header("galeria")}<a class="back-link" href="#galeria">Volver a proyectos</a>${heading(project.title, project.summary)}<div class="detail-layout"><article class="detail-main">${visual(project.id)}<p class="sample-note">Esquema de pantalla · Caso de ejemplo</p><section class="detail-block"><h2>El contexto</h2><p>${project.context}</p></section><section class="detail-block"><h2>Las decisiones</h2><p>${project.approach}</p></section><section class="detail-block"><h2>El resultado propuesto</h2><p>${project.result}</p></section></article><aside class="detail-meta" aria-label="Información del proyecto"><dl><dt>Participación</dt><dd>${project.role}</dd><dt>Herramientas y enfoque</dt><dd>${tags(project.tech)}</dd><dt>Tipo de contenido</dt><dd>Ejemplo de estructura para el portafolio</dd></dl><div class="actions"><button type="button" class="button secondary" disabled>Demo pendiente</button><button type="button" class="button secondary" disabled>Repositorio pendiente</button></div><p class="sample-note">Los enlaces se conectarán con proyectos verificables.</p><a class="text-link" href="#contacto">Hablemos de un proyecto</a></aside></div>${footer()}`;
  }
  function contact() {
    return `${header("contacto")}${heading("Toda idea empieza conversando.", "Un espacio para hablar de un proyecto o conectar profesionalmente.")}<div class="contact-layout"><section class="contact-info"><h2>Escríbeme directamente</h2><p class="sample-note">Correo de ejemplo</p><p class="contact-address">kevin@example.com</p><div class="actions"><button type="button" class="button secondary" data-action="copy">Copiar correo de ejemplo</button></div><span class="copy-status" id="copy-status" role="status"></span><div class="contact-socials"><h2>También por aquí</h2><div class="actions"><button type="button" class="button secondary" disabled>GitHub pendiente</button><button type="button" class="button secondary" disabled>LinkedIn pendiente</button></div><p>El correo y los perfiles definitivos se incorporarán antes de publicar.</p></div></section><form class="contact-form" novalidate><h2>Cuéntame qué tienes en mente</h2><p class="sample-note">Formulario de demostración. No envía mensajes.</p><label for="contact-name">Tu nombre</label><input id="contact-name" name="name" autocomplete="name" maxlength="100" required aria-describedby="form-status" /><label for="contact-email">Tu correo</label><input id="contact-email" name="email" type="email" autocomplete="email" required aria-describedby="form-status" /><label for="contact-message">Tu idea</label><textarea id="contact-message" name="message" maxlength="3000" required aria-describedby="form-status"></textarea><button class="button" type="submit">Simular envío</button><p class="form-status" id="form-status" role="status">Puedes usar datos ficticios para probar este flujo.</p></form></div>${footer()}`;
  }
  function about() {
    return `${header("sobre-mi")}${heading("Soy Kevin. Este es mi espacio.", "Un lugar para conocer mi trabajo, mis habilidades y las ideas que quiero construir.")}<div class="about-layout"><div class="about-story"><p>Me interesa cómo una idea se convierte en una experiencia que alguien puede entender y usar.</p><p>En este portafolio, el mundo sirve como punto de partida: cada zona conecta con una parte del perfil y siempre existe una forma directa de llegar al contenido.</p><p>El trabajo se presenta desde su contexto y las decisiones que le dieron forma.</p><div class="actions"><a class="button" href="#galeria">Conocer mi trabajo</a><button class="button secondary" type="button" disabled>CV pendiente</button></div><p class="sample-note">Propuesta de texto para el perfil. La trayectoria y el CV requieren contenido definitivo.</p></div><aside class="about-facts"><section class="about-fact"><h2>Lo que estoy construyendo</h2><p>Un portafolio espacial con React, TypeScript y Three.js.</p></section><section class="about-fact"><h2>Cómo se presenta el trabajo</h2><p>Contexto, participación, decisiones y resultados verificables.</p></section><section class="about-fact"><h2>Por dónde empezar</h2><p>Explora el mundo a tu ritmo o consulta los proyectos desde la vista en lista.</p><a class="text-link" href="#lista">Abrir portafolio en lista</a></section></aside></div><section class="about-path"><h2>De una idea a una experiencia</h2><ol><li>Entender el problema y a quién afecta.</li><li>Explorar la estructura y las interacciones.</li><li>Construir, comprobar y ajustar.</li></ol><p class="sample-note">Estructura editorial propuesta para explicar una forma de trabajar.</p></section>${footer()}`;
  }
  function list() {
    return `${header("lista")}<div class="list-page">${heading("Todo el portafolio, a tu ritmo.", "Perfil, trabajo y contacto en una lectura directa, sin navegar por el mundo 3D.")}<nav class="list-navigation" aria-label="Secciones del portafolio"><a href="#lista/perfil">Sobre mí</a><a href="#lista/proyectos">Proyectos</a><a href="#lista/habilidades">Habilidades</a><a href="#lista/contacto">Contacto</a></nav><section class="list-section" id="perfil"><h2 tabindex="-1">Sobre mí</h2><div><p>Soy Kevin Abadia. Este portafolio reúne mi trabajo, mis habilidades y las ideas que quiero construir.</p><a class="text-link" href="#sobre-mi">Conocer el perfil</a></div></section><section class="list-section" id="proyectos"><h2 tabindex="-1">Proyectos</h2><div>${PROJECTS.map((project) => `<article class="project-row"><div><h3>${project.title}</h3><p>${project.summary}</p></div><a class="text-link" href="#detalle/${project.id}" aria-label="Ver ${project.title}">Ver caso</a></article>`).join("")}<p class="sample-note">Proyectos de ejemplo para revisar el contenido y sus enlaces internos.</p></div></section><section class="list-section" id="habilidades"><h2 tabindex="-1">Habilidades</h2><div><dl class="skills-list"><div><dt>Interfaz web</dt><dd>React y TypeScript en la base de este portafolio.</dd></div><div><dt>Experiencia 3D</dt><dd>Three.js y React Three Fiber para el mundo y su cámara.</dd></div><div><dt>Diseño del recorrido</dt><dd>Wireframes, orientación y alternativas de navegación.</dd></div></dl><a class="text-link" href="#detalle/portafolio">Verlas en el portafolio espacial</a></div></section><section class="list-section" id="contacto"><h2 tabindex="-1">Contacto</h2><div><p>Conversemos sobre una idea o un proyecto.</p><a class="button" href="#contacto">Abrir contacto</a></div></section></div>${footer()}`;
  }
  function mobile() {
    return `<div class="mobile-exploration"><header class="mobile-top"><a class="site-brand" href="#bienvenida"><span class="brand-mark">ka</span>Kevin Abadia</a><a class="text-link" href="#lista">Ver lista</a></header><section class="mobile-world"><h1 tabindex="-1">Explora el mundo.</h1><p>Zona seleccionada: Proyectos</p>${world()}</section>${sheetOpen ? `<section class="mobile-sheet" aria-labelledby="sheet-title"><div class="sheet-heading"><h2 id="sheet-title">Proyectos</h2><button class="close-sheet" type="button" data-action="close-sheet" aria-label="Cerrar ficha de proyectos">Cerrar</button></div><p class="sheet-intro">Una primera mirada al trabajo. Abre el caso para conocer los detalles.</p>${visual("portafolio")}<h3>Portafolio espacial</h3>${tags(["React", "TypeScript", "Three.js"])}<p class="sheet-intro" style="margin-top:12px">Un mundo navegable para presentar trabajo y habilidades. Contenido de ejemplo.</p><a class="button" href="#detalle/portafolio">Ver detalle del proyecto</a><a class="text-link" href="#galeria">Ver todos los proyectos</a></section>` : `<div class="mobile-reopen"><p>La ficha está cerrada. Puedes abrirla de nuevo o elegir otra zona.</p><button class="button" type="button" data-action="open-sheet">Abrir ficha de proyectos</button></div>`}<nav class="mobile-tabs" aria-label="Navegación móvil"><a href="#sobre-mi">Sobre mí</a><a href="#movil" aria-current="page" data-action="open-sheet">Proyectos</a><a href="#lista/habilidades">Habilidades</a><a href="#contacto">Contacto</a></nav></div>`;
  }

  function notify() {
    if (window.parent === window) return;
    window.parent.postMessage({ source: "wireframe-preview", height: Math.ceil(screen.getBoundingClientRect().height) }, location.origin);
  }
  function render(focus = false) {
    const route = parseRoute(location.hash);
    if (route.view === "movil" && lastRenderedView !== "movil") sheetOpen = true;
    lastRenderedView = route.view;
    const pages = { bienvenida: welcome, exploracion: exploration, mapa: map, galeria: gallery, detalle: () => detail(route.detail), contacto: contact, "sobre-mi": about, lista: list, movil: mobile };
    screen.className = route.view === "movil" ? "" : "screen-page";
    screen.innerHTML = pages[route.view]();
    document.title = `${VIEWS.find((item) => item.id === route.view).title} · Wireframe`;
    if (focus) {
      screen.querySelector("h1")?.focus({ preventScroll: true });
      if (window.parent !== window) window.parent.postMessage({ source: "wireframe-preview", hash: location.hash || "#bienvenida" }, location.origin);
    }
    if (route.view === "lista" && ["perfil", "proyectos", "habilidades", "contacto"].includes(route.detail)) {
      requestAnimationFrame(() => {
        const section = document.getElementById(route.detail);
        section?.querySelector("h2")?.focus({ preventScroll: true });
        section?.scrollIntoView({ block: "start" });
      });
    }
    requestAnimationFrame(notify);
  }
  window.addEventListener("hashchange", () => render(true));
  window.addEventListener("message", (event) => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.source !== "wireframe-atlas") return;
    if (typeof event.data.hash === "string" && event.data.hash !== location.hash) location.hash = event.data.hash;
    else notify();
  });
  screen.addEventListener("click", async (event) => {
    const control = event.target.closest("[data-filter], [data-action]");
    if (!control) return;
    if (control.dataset.filter) {
      galleryFilter = control.dataset.filter;
      render();
      screen.querySelector(`[data-filter="${galleryFilter}"]`)?.focus({ preventScroll: true });
    }
    if (control.dataset.action === "reset") document.getElementById("world-status").textContent = "Vista general restaurada. Estás en la plaza central.";
    if (control.dataset.action === "close-sheet" || control.dataset.action === "open-sheet") {
      event.preventDefault();
      sheetOpen = control.dataset.action === "open-sheet";
      render();
      screen.querySelector(sheetOpen ? ".close-sheet" : '[data-action="open-sheet"]')?.focus({ preventScroll: true });
    }
    if (control.dataset.action === "copy") {
      const status = document.getElementById("copy-status");
      try { await navigator.clipboard.writeText("kevin@example.com"); status.textContent = "Correo de ejemplo copiado."; }
      catch { status.textContent = "No se pudo copiar. Puedes seleccionar kevin@example.com y copiarlo manualmente."; }
      notify();
    }
  });
  screen.addEventListener("submit", (event) => {
    const form = event.target;
    if (!form.matches(".contact-form")) return;
    event.preventDefault();
    const fields = [...form.querySelectorAll("input, textarea")];
    fields.forEach((field) => field.removeAttribute("aria-invalid"));
    const invalid = fields.find((field) => !field.value.trim() || !field.validity.valid);
    const status = document.getElementById("form-status");
    if (invalid) {
      invalid.setAttribute("aria-invalid", "true");
      status.dataset.state = "error";
      status.textContent = invalid.type === "email" && invalid.value.trim() ? "Escribe un correo con un formato válido, por ejemplo nombre@example.com." : `Completa el campo «${form.querySelector(`label[for="${invalid.id}"]`).textContent}» para continuar.`;
      invalid.focus();
    } else {
      status.dataset.state = "success";
      status.textContent = "Simulación completa. No se ha enviado ningún mensaje. Puedes cambiar los datos y volver a probar.";
    }
    notify();
  });
  new ResizeObserver(() => requestAnimationFrame(notify)).observe(screen);
  render();
})();
