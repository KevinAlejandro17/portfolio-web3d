import { useEffect, useRef } from "react";
import { ZONES } from "../scene/world";
import { type View } from "./routes";
import ProjectGallery from "../content/ProjectGallery";
import SiteNavigation from "./SiteNavigation";
import SpatialMap from "./SpatialMap";

import {
  Profile,
  Projects,
  Skills,
  Contact,
  ProjectDetail,
} from "../content/PortfolioContent";
import { PROJECTS, projectTitle } from "../content/portfolio";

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
  const project = PROJECTS.find((item) => item.id === section);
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
      <div className="content-actions">
        <a className="back-link" href="#exploracion">
          Volver al mundo
        </a>
      </div>
      <h1 tabIndex={-1}>
        {view === "detalle"
          ? project
            ? projectTitle(project)
            : "Proyecto no encontrado"
          : titles[view]}
      </h1>
      {view === "sobre-mi" && (
        <>
          <section aria-label="Perfil de Kevin Abadia">
            <Profile />
          </section>
          <section aria-label="Habilidades del portafolio">
            <h2>Habilidades en este proyecto</h2>
            <p className="section-note">
              Estas tecnologías están verificadas en el repositorio; no
              representan niveles de dominio ni experiencia laboral acreditada.
            </p>
            <Skills />
          </section>
        </>
      )}
      {view === "mapa" && <SpatialMap />}
      {view === "galeria" && <ProjectGallery />}
      {view === "contacto" && <Contact />}
      {view === "detalle" && (
        <>
          <div className="detail-top-nav">
            <a className="back-link" href="#galeria">
              Volver a proyectos
            </a>
          </div>
          {project ? (
            <ProjectDetail project={project} />
          ) : (
            <p>El proyecto solicitado no está disponible.</p>
          )}
        </>
      )}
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
