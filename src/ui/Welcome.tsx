import { useEffect, useRef } from "react";
import WorldIllustration from "./WorldIllustration";
import Icon from "./Icon";
import { ZONES } from "../scene/world";
import SiteNavigation from "./SiteNavigation";
import { ZONE_DESTINATIONS } from "./routes";

export default function Welcome({ onExplore }: { onExplore: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = "Kevin Abadia · Portafolio 3D";
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  return (
    <main className="welcome">
      <header className="welcome-header">
        <div className="welcome-header-top">
          <a className="welcome-signature" href="#bienvenida" aria-label="Kevin Abadia, inicio" aria-current="page">
            Kevin Abadia
          </a>
          <nav className="welcome-routes" aria-label="Forma de recorrer el portafolio">
            <a href="#exploracion">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5M3 7l9 5v10" />
              </svg>
              Mundo 3D
            </a>
            <a href="#lista">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1" />
              </svg>
              Vista en lista
            </a>
          </nav>
        </div>
        <SiteNavigation current="bienvenida" />
      </header>
      <section className="hero" aria-labelledby="welcome-title">
        <div className="hero-copy">
          <p className="eyebrow">
            <span /> UN ESPACIO PARA CONOCERME
          </p>
          <h1 id="welcome-title" ref={heading} tabIndex={-1}>
            Ideas que toman
            <br />
            otra <em>dimensión.</em>
          </h1>
          <p className="intro">
            Soy <strong>Kevin Abadia.</strong> Bienvenido a mi portafolio: un
            pequeño mundo para explorar mi trabajo, mis habilidades y lo que
            viene.
          </p>
          <div className="hero-actions">
            <button className="explore-button" onClick={onExplore}>
              Explorar portafolio <Icon />
            </button>
            <a className="secondary-entry" href="#galeria">
              Ir a proyectos
            </a>
          </div>
          <p className="entry-note">A tu ritmo. Desde cualquier ángulo.</p>
        </div>
        <figure className="hero-art">
          <WorldIllustration />
          <figcaption>
            <span>FIG. 01 — EL ESPACIO</span>
            <span>Una primera mirada</span>
          </figcaption>
        </figure>
      </section>
      <section
        className="zone-index"
        aria-label="Las cuatro zonas del portafolio"
      >
        <p className="index-title">
          UN MUNDO,{" "}
          <br />
          CUATRO PARADAS.
        </p>
        <ol>
          {ZONES.map((zone) => (
            <li key={zone.id}>
              <a href={ZONE_DESTINATIONS[zone.id]}>
                <span className="zone-number">{zone.number}</span>
                <span>{zone.label}</span>
                <span
                  className="zone-marker"
                  style={{ background: zone.color }}
                />
              </a>
            </li>
          ))}
        </ol>
      </section>
      <footer className="welcome-footer">
        <span>KEVIN ABADIA © {new Date().getFullYear()}</span>
        <span>
          DISEÑADO PARA EXPLORAR <Icon />
        </span>
      </footer>
    </main>
  );
}
