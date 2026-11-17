import { useEffect, useRef, useState, type CSSProperties } from "react";
import Icon from "./Icon";
import { ZONES, type ZoneId } from "../scene/world";
import { ZONE_DESTINATIONS } from "./routes";
import SiteNavigation from "./SiteNavigation";

const Chevron = ({ back = false }: { back?: boolean }) => (
  <svg
    className="icon"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    aria-hidden="true"
  >
    <path d={back ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);

/** Guided route: the camera visits each stop in order; entering stays optional. */
function Tour({
  focus,
  onFocus,
  onLeave,
}: {
  focus: ZoneId | null;
  onFocus: (zone: ZoneId) => void;
  onLeave: () => void;
}) {
  const index = ZONES.findIndex((zone) => zone.id === focus);
  const zone = ZONES[index];
  const go = (offset: number) =>
    onFocus(ZONES[(index + offset + ZONES.length) % ZONES.length].id);
  if (!zone)
    return (
      <div className="tour" role="group" aria-label="Recorrido guiado">
        <button className="tour-start" onClick={() => onFocus(ZONES[0].id)}>
          <span className="tour-start-dot" aria-hidden="true" />
          Iniciar recorrido
          <small>{ZONES.length} paradas</small>
          <Chevron />
        </button>
      </div>
    );
  return (
    <div className="tour" role="group" aria-label="Recorrido guiado">
      <article
        className="tour-card"
        key={zone.id}
        style={{ "--zone": zone.color } as CSSProperties}
      >
        <header>
          <p>
            Parada {zone.number}
            <span> / {String(ZONES.length).padStart(2, "0")}</span>
          </p>
          <button
            className="tour-close"
            onClick={onLeave}
            aria-label="Salir del recorrido y volver a la vista general"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <h2>{zone.label}</h2>
        <p className="tour-copy">{zone.tagline}</p>
        <ol className="tour-progress" aria-label="Progreso del recorrido">
          {ZONES.map((item) => (
            <li key={item.id}>
              <button
                className={item.id === zone.id ? "is-active" : ""}
                style={{ "--zone": item.color } as CSSProperties}
                aria-label={`Ir a la parada ${item.number}: ${item.label}`}
                aria-current={item.id === zone.id ? "step" : undefined}
                onClick={() => onFocus(item.id)}
              />
            </li>
          ))}
        </ol>
        <div className="tour-actions">
          <button
            className="tour-step"
            onClick={() => go(-1)}
            aria-label="Parada anterior"
          >
            <Chevron back />
          </button>
          <a className="tour-enter" href={ZONE_DESTINATIONS[zone.id]}>
            Entrar a {zone.label} <Icon />
          </a>
          <button
            className="tour-step"
            onClick={() => go(1)}
            aria-label="Parada siguiente"
          >
            <Chevron />
          </button>
        </div>
      </article>
    </div>
  );
}

export default function SceneOverlay({
  focus,
  onFocus,
  onBack,
  onReset,
}: {
  focus: ZoneId | null;
  onFocus: (zone: ZoneId | null) => void;
  onBack: () => void;
  onReset: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const active = ZONES.find((zone) => zone.id === focus);
  useEffect(() => {
    document.title = "El mundo de Kevin · Portafolio 3D";
    title.current?.focus();
  }, []);
  useEffect(() => {
    if (active)
      setAnnouncement(
        `Parada ${active.number} de ${ZONES.length}: ${active.label}. ${active.tagline}`,
      );
  }, [active]);
  return (
    <>
      <header className="scene-header">
        <div>
          <p className="eyebrow">
            {active
              ? `RECORRIDO / PARADA ${active.number}`
              : "PORTAFOLIO / VISTA GENERAL"}
          </p>
          <h1 ref={title} tabIndex={-1}>
            El mundo de Kevin<span>.</span>
          </h1>
        </div>
        <SiteNavigation current="exploracion" />
        <button className="quiet-button" onClick={onBack}>
          Volver al inicio <Icon />
        </button>
      </header>
      <aside className="scene-legend" aria-label="Mapa de zonas">
        <p>CUATRO PARADAS</p>
        <ol>
          {ZONES.map((zone) => (
            <li key={zone.id} className={zone.id === focus ? "is-active" : ""}>
              <a href={ZONE_DESTINATIONS[zone.id]}>
                <span style={{ background: zone.color }} />
                {zone.number} / {zone.label}
              </a>
            </li>
          ))}
        </ol>
        <a href="#mapa">Ver mapa</a>
        <span>Toca una zona del mundo para acercarte</span>
      </aside>
      <div className="scene-toolbar">
        <details className="camera-help">
          <summary id="camera-help">Controles de la cámara</summary>
          <p>
            <strong>Haz tuyo el punto de vista.</strong>
            <span>Arrastra para girar · Rueda o dos dedos para zoom.</span>
            <span>Toca una zona para acercarte; Escape vuelve a la vista general.</span>
            <span>Teclado: enfoca el mundo y usa flechas, +/− e Inicio.</span>
          </p>
        </details>
        <Tour
          focus={focus}
          onFocus={onFocus}
          onLeave={() => {
            onFocus(null);
            setAnnouncement("Vista general.");
          }}
        />
        <button
          className="quiet-button"
          onClick={() => {
            onReset();
            setAnnouncement("Vista inicial restablecida.");
          }}
        >
          Restablecer vista <Icon reset />
        </button>
      </div>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </>
  );
}
