import { useEffect, useRef } from "react";
import { ZONES } from "../scene/world";
import { type View } from "./routes";
import SiteNavigation from "./SiteNavigation";
import SpatialMap from "./SpatialMap";

function Profile() {
  return (
    <>
      <p>
        Soy Kevin Abadia. Este portafolio reúne mi trabajo y las ideas que
        quiero construir.
      </p>
      <p>
        Estoy construyendo una experiencia espacial con React, TypeScript y
        Three.js, con formas directas de consultar el contenido.
      </p>
      <a href="#galeria">Conocer mi trabajo</a>
      <p>
        La trayectoria ampliada y el CV se incorporarán con el contenido
        definitivo.
      </p>
      <button disabled>CV pendiente</button>
    </>
  );
}
function Projects() {
  return (
    <article className="project-card">
      <p className="eyebrow">EXPERIENCIA 3D</p>
      <h2>Portafolio espacial</h2>
      <p>
        Un mundo para presentar trabajo y habilidades mediante cuatro zonas.
      </p>
      <p>React · TypeScript · Three.js · React Three Fiber</p>
      <a href="#detalle/portafolio">Ver proyecto</a>
      <p className="content-note">
        En desarrollo: bienvenida, modelos 3D originales, avatar estilizado y
        cámara. Los contenidos definitivos y las interacciones se incorporan en
        los próximos sprints.
      </p>
    </article>
  );
}
function Skills() {
  return (
    <dl className="skills-list">
      <dt>Interfaz web</dt>
      <dd>React y TypeScript en la base de este portafolio.</dd>
      <dt>Experiencia 3D</dt>
      <dd>
        Three.js, React Three Fiber y Drei para la escena y sus controles.
      </dd>
      <dt>Diseño del recorrido</dt>
      <dd>Wireframes, orientación espacial y navegación HTML.</dd>
    </dl>
  );
}
function Contact() {
  return (
    <>
      <p>Puedes consultar mi trabajo y conectar desde mi perfil de GitHub.</p>
      <a
        href="https://github.com/KevinAlejandro17"
        target="_blank"
        rel="noopener noreferrer"
      >
        Abrir GitHub de Kevin Abadia (nueva pestaña)
      </a>
      <p>
        El correo, otros perfiles y el formulario se incorporarán cuando estén
        configurados. Aquí no se envían mensajes.
      </p>
    </>
  );
}
const titles: Partial<Record<View, string>> = {
  mapa: "Un mundo con cuatro paradas.",
  galeria: "Ideas puestas en práctica.",
  "sobre-mi": "Soy Kevin. Este es mi espacio.",
  lista: "Todo el portafolio, a tu ritmo.",
  contacto: "Toda idea empieza conversando.",
  detalle: "Portafolio espacial",
};
/** HTML destinations stay mounted independently of the renderer and its errors. */
export default function ContentViews({
  view,
  section,
}: {
  view: View;
  section: string;
}) {
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const target =
      view === "lista" &&
      ["perfil", "proyectos", "habilidades", "contacto"].includes(section)
        ? main.current?.querySelector<HTMLElement>(`#${section} > h2`)
        : main.current?.querySelector<HTMLElement>("h1");
    target?.focus({ preventScroll: true });
    if (view === "lista" && section && target)
      target.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
    document.title = `${titles[view] || "Portafolio"} · Kevin Abadia`;
  }, [view, section]);
  return (
    <main className="content-page" ref={main}>
      <header className="site-header">
        <a className="brand" href="#bienvenida">
          ka / Kevin Abadia
        </a>
        <SiteNavigation current={view} />
      </header>
      <a className="back-link" href="#exploracion">
        Volver al mundo
      </a>
      <h1 tabIndex={-1}>
        {view === "detalle" && section !== "portafolio"
          ? "Proyecto no encontrado"
          : titles[view]}
      </h1>
      {view === "sobre-mi" && <Profile />}
      {view === "mapa" && <SpatialMap />}
      {view === "galeria" && <Projects />}
      {view === "contacto" && <Contact />}
      {view === "detalle" &&
        (section === "portafolio" ? (
          <>
            <a href="#galeria">Volver a proyectos</a>
            <h2>El contexto</h2>
            <p>
              Presentar el perfil y el trabajo mediante un mundo con cuatro
              zonas y una alternativa de lectura directa.
            </p>
            <h2>Las decisiones</h2>
            <p>
              Separar la interfaz HTML del renderizador 3D, compartir destinos y
              conservar la navegación si falla WebGL.
            </p>
            <h2>Estado del proyecto</h2>
            <p>
              En desarrollo. La base utiliza React, Vite, TypeScript, Three.js,
              React Three Fiber y Drei.
            </p>
            <a
              href="https://github.com/KevinAlejandro17/portfolio-web3d"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver repositorio (nueva pestaña)
            </a>
          </>
        ) : (
          <p>
            El proyecto solicitado no está disponible.{" "}
            <a href="#galeria">Volver a proyectos</a>
          </p>
        ))}
      {view === "lista" && (
        <>
          <p>
            Perfil, proyectos, habilidades y contacto, sin necesitar el mundo
            3D.
          </p>
          <nav
            className="list-navigation"
            aria-label="Secciones del portafolio"
          >
            {ZONES.map((zone) => (
              <a
                key={zone.id}
                href={`#lista/${{ about: "perfil", projects: "proyectos", skills: "habilidades", contact: "contacto" }[zone.id]}`}
              >
                {zone.label}
              </a>
            ))}
          </nav>
          <section id="perfil">
            <h2 tabIndex={-1}>Sobre mí</h2>
            <Profile />
          </section>
          <section id="proyectos">
            <h2 tabIndex={-1}>Proyectos</h2>
            <Projects />
          </section>
          <section id="habilidades">
            <h2 tabIndex={-1}>Habilidades</h2>
            <Skills />
          </section>
          <section id="contacto">
            <h2 tabIndex={-1}>Contacto</h2>
            <Contact />
          </section>
        </>
      )}
      <footer className="content-footer">
        <a href="#bienvenida">Volver al inicio</a>
        <a href="#lista">Vista en lista</a>
        <a href="#contacto">Contacto</a>
      </footer>
    </main>
  );
}
