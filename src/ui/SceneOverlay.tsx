import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PROJECTS, projectHref, projectTitle } from "../content/portfolio";
import type { CameraMode } from "../scene/input";
import type { LightingPreset } from "../scene/lighting";
import { usePortfolioStore, type QualityLevel } from "../scene/store";
import { ZONES, type ZoneId } from "../scene/world";
import Icon from "./Icon";
import { ZONE_DESTINATIONS } from "./routes";
import VirtualJoystick from "./VirtualJoystick";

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
  const start = useRef<HTMLButtonElement>(null);
  const enter = useRef<HTMLAnchorElement>(null);
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (enter.current ?? start.current)?.focus({ preventScroll: true });
  }, [focus]);
  const leave = () => {
    moveFocus.current = true;
    onLeave();
  };
  const go = (offset: number) =>
    onFocus(ZONES[(index + offset + ZONES.length) % ZONES.length].id);
  if (!zone)
    return (
      <div className="tour" role="group" aria-label="Recorrido guiado">
        <button
          ref={start}
          className="tour-start"
          onClick={() => {
            moveFocus.current = true;
            onFocus(ZONES[0].id);
          }}
        >
          Iniciar recorrido
          <Chevron />
        </button>
      </div>
    );
  return (
    <div className="tour" role="group" aria-label="Recorrido guiado">
      <article
        className="tour-card"
        onKeyDown={(event) => {
          if (event.key === "Escape") leave();
        }}
      >
        <header>
          <p>
            Parada {zone.number}
            <span> / {String(ZONES.length).padStart(2, "0")}</span>
          </p>
          <button
            className="tour-close"
            onClick={leave}
            aria-label="Salir del recorrido y volver a la vista general"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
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
          <a ref={enter} className="tour-enter" href={ZONE_DESTINATIONS[zone.id]}>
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

function SceneHeader({ onBack }: { onBack: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  const focus = usePortfolioStore((s) => s.focus);

  useEffect(() => {
    document.title = "El mundo de Kevin · Portafolio 3D";
    title.current?.focus();
  }, []);

  return (
    <header className="scene-header">
      <div className="scene-bar scene-title">
        <button
          onClick={onBack}
          aria-label="Volver al inicio"
          title="Volver al inicio"
        >
          <Chevron back />
        </button>
        <h1 ref={title} tabIndex={-1}>
          El mundo de Kevin<span>.</span>
        </h1>
      </div>
      <nav className="scene-bar" aria-label="Navegación del portafolio">
        <button popoverTarget="scene-sections">
          Secciones <Chevron />
        </button>
        <div className="scene-panel" id="scene-sections" popover="auto">
          <ol>
            {ZONES.map((zone) => (
              <li key={zone.id}>
                <a
                  href={ZONE_DESTINATIONS[zone.id]}
                  aria-current={zone.id === focus ? "location" : undefined}
                >
                  <i style={{ background: zone.color }} aria-hidden="true" />
                  <span>{zone.number}</span>
                  {zone.label}
                </a>
              </li>
            ))}
          </ol>
          <a href="#mapa">Ver mapa <Icon /></a>
          {PROJECTS.map((project) => (
            <a key={project.id} href={projectHref(project.id)}>
              Abrir {projectTitle(project)} <Icon />
            </a>
          ))}
        </div>
        <a href="#lista" aria-label="Vista en lista" title="Vista en lista">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1" />
          </svg>
          <span>Vista en lista</span>
        </a>
      </nav>
    </header>
  );
}

function SceneSettings({ announce }: { announce: (message: string) => void }) {
  const mode = usePortfolioStore((s) => s.mode);
  const lighting = usePortfolioStore((s) => s.lighting);
  const quality = usePortfolioStore((s) => s.quality);
  const debugPhysics = usePortfolioStore((s) => s.debugPhysics);
  const debugMode = usePortfolioStore((s) => s.debugMode);
  const muted = usePortfolioStore((s) => s.muted);
  const setMode = usePortfolioStore((s) => s.setMode);
  const setLighting = usePortfolioStore((s) => s.setLighting);
  const setQuality = usePortfolioStore((s) => s.setQuality);
  const toggleDebugPhysics = usePortfolioStore((s) => s.toggleDebugPhysics);
  const setDebugMode = usePortfolioStore((s) => s.setDebugMode);
  const toggleMuted = usePortfolioStore((s) => s.toggleMuted);
  const resetWorld = usePortfolioStore((s) => s.resetWorld);

  return (
    <div className="scene-bar scene-tools">
      <button popoverTarget="scene-settings">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M3 7h3m5 0h10M3 17h10m5 0h3" />
          <circle cx="8.5" cy="7" r="2.5" />
          <circle cx="15.5" cy="17" r="2.5" />
        </svg>
        Ajustes
      </button>
      <section
        className="scene-panel"
        id="scene-settings"
        popover="auto"
        aria-label="Ajustes del mundo"
      >
        <label>
          Cámara
          <select
            value={mode}
            onChange={(event) => setMode(event.target.value as CameraMode)}
            aria-label="Modo de cámara"
          >
            <option value="orbit">Orbital</option>
            <option value="third-person">Pilotar nave</option>
          </select>
        </label>
        <label>
          Luz
          <select
            value={lighting}
            onChange={(event) => setLighting(event.target.value as LightingPreset)}
            aria-label="Ambiente de luz"
          >
            <option value="daylight">Día</option>
            <option value="evening">Atardecer</option>
          </select>
        </label>
        <label>
          Calidad
          <select
            value={quality}
            onChange={(event) => {
              const next = event.target.value as QualityLevel;
              setQuality(next);
              announce(
                next === "low"
                  ? "Calidad gráfica reducida."
                  : "Calidad gráfica alta.",
              );
            }}
            aria-label="Calidad gráfica"
          >
            <option value="high">Alta</option>
            <option value="low">Baja</option>
          </select>
        </label>
        <button
          aria-pressed={!muted}
          data-audio-toggle="true"
          onClick={() => {
            toggleMuted();
            announce(
              muted ? "Sonido espacial activado." : "Sonido espacial silenciado.",
            );
          }}
        >
          Sonido
        </button>
        <details className="camera-help">
          <summary>Controles de la cámara</summary>
          <p id="camera-help">
            {mode === "orbit" ? (
              <>
                <span>
                  Arrastra para girar. Usa la rueda o dos dedos para acercarte.
                </span>
                <span>Toca una zona para enfocarla o haz doble clic para entrar.</span>
                <span>
                  Con el mundo enfocado, usa las flechas para girar y +/− para
                  el zoom. Inicio restablece la vista y Escape sale de la
                  parada.
                </span>
              </>
            ) : (
              <>
                <span>
                  Avanza con W y retrocede con S. Gira con A y D o arrastra
                  en horizontal. También puedes usar las flechas o la palanca.
                  La cámara sigue la nave. Suelta para frenar.
                </span>
                <span>
                  Elige una isla en el minimapa y avanza. Si giras, recuperas
                  el control del rumbo. Usa Q y E para ajustes finos, Shift
                  para acelerar, Espacio para elevarte y la rueda para el zoom.
                  Al llegar a una isla, pulsa Enter para abrirla.
                </span>
              </>
            )}
          </p>
        </details>
        <details>
          <summary>Opciones técnicas</summary>
          <button
            aria-pressed={debugPhysics || debugMode}
            disabled={debugMode}
            onClick={toggleDebugPhysics}
          >
            Ver colliders
          </button>
          {import.meta.env.DEV && (
            <button
              aria-pressed={debugMode}
              onClick={() => setDebugMode(!debugMode)}
            >
              Debug 3D
            </button>
          )}
        </details>
      </section>
      <button
        aria-label="Restablecer vista"
        title="Restablecer vista"
        onClick={() => {
          resetWorld();
          announce("Vista inicial restablecida.");
        }}
      >
        <Icon reset />
      </button>
    </div>
  );
}

export default function SceneOverlay({ onBack }: { onBack: () => void }) {
  const mode = usePortfolioStore((s) => s.mode);
  const focus = usePortfolioStore((s) => s.focus);
  const nearbyZone = usePortfolioStore((s) => s.nearbyZone);
  const setMode = usePortfolioStore((s) => s.setMode);
  const setFocus = usePortfolioStore((s) => s.setFocus);
  const [announcement, setAnnouncement] = useState("");
  const active = ZONES.find((zone) => zone.id === focus);
  const nearby = ZONES.find((zone) => zone.id === nearbyZone);

  useEffect(() => {
    if (nearby) {
      setAnnouncement(
        `Llegaste a la zona ${nearby.number}: ${nearby.label}. Puedes entrar o seguir explorando.`,
      );
    } else if (active) {
      setAnnouncement(
        `Parada ${active.number} de ${ZONES.length}: ${active.label}. ${active.tagline}`,
      );
    }
  }, [active, nearby]);

  return (
    <>
      <SceneHeader onBack={onBack} />
      {mode === "third-person" && nearby && (
        <aside
          className="zone-sensor-banner"
          data-sensor-zone={nearby.id}
          style={{ "--zone": nearby.color } as CSSProperties}
          aria-label={`Zona cercana: ${nearby.label}`}
        >
          <span className="sensor-dot" aria-hidden="true" />
          <div>
            <small>Zona {nearby.number}</small>
            <strong>{nearby.label}</strong>
          </div>
          <a className="sensor-cta" href={ZONE_DESTINATIONS[nearby.id]} aria-keyshortcuts="Enter">
            Abrir {nearby.label}
            <kbd aria-hidden="true">↵</kbd>
          </a>
        </aside>
      )}
      {mode === "third-person" && <VirtualJoystick />}
      <div className="scene-toolbar">
        {(mode === "third-person" || !focus) && (
          <button className="tour-start pilot-toggle" onClick={() => {
            const pilot = mode === "orbit";
            setMode(pilot ? "third-person" : "orbit");
            if (pilot) {
              document.querySelector<HTMLCanvasElement>(".canvas-container canvas")?.focus({preventScroll:true});
              setAnnouncement("Gira con A y D o elige una isla en el minimapa. Avanza con W o empuja la palanca hacia arriba.");
            }
          }}>
            {mode === "orbit" ? "Pilotar nave" : "Vista general"}
          </button>
        )}
        {mode === "orbit" && (
          <Tour
            focus={focus}
            onFocus={(zone) => {
              if (mode !== "orbit") setMode("orbit");
              setFocus(zone);
            }}
            onLeave={() => {
              setFocus(null);
              setAnnouncement("Vista general.");
            }}
          />
        )}
        <SceneSettings announce={setAnnouncement} />
      </div>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </>
  );
}
