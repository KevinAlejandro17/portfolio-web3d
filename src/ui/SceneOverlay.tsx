import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { CameraMode } from "../scene/input";
import type { LightingPreset } from "../scene/lighting";
import { usePortfolioStore, type QualityLevel } from "../scene/store";
import { ZONES, type ZoneId } from "../scene/world";
import Icon from "./Icon";
import { ZONE_DESTINATIONS } from "./routes";
import SiteNavigation from "./SiteNavigation";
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

export default function SceneOverlay({ onBack }: { onBack: () => void }) {
  const mode = usePortfolioStore((s) => s.mode);
  const lighting = usePortfolioStore((s) => s.lighting);
  const quality = usePortfolioStore((s) => s.quality);
  const focus = usePortfolioStore((s) => s.focus);
  const nearbyZone = usePortfolioStore((s) => s.nearbyZone);
  const debugPhysics = usePortfolioStore((s) => s.debugPhysics);
  const debugMode = usePortfolioStore((s) => s.debugMode);
  const muted = usePortfolioStore((s) => s.muted);

  const setMode = usePortfolioStore((s) => s.setMode);
  const setLighting = usePortfolioStore((s) => s.setLighting);
  const setQuality = usePortfolioStore((s) => s.setQuality);
  const setFocus = usePortfolioStore((s) => s.setFocus);
  const toggleDebugPhysics = usePortfolioStore((s) => s.toggleDebugPhysics);
  const setDebugMode = usePortfolioStore((s) => s.setDebugMode);
  const toggleMuted = usePortfolioStore((s) => s.toggleMuted);
  const resetWorld = usePortfolioStore((s) => s.resetWorld);

  const title = useRef<HTMLHeadingElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const active = ZONES.find((zone) => zone.id === focus);
  const nearby = ZONES.find((zone) => zone.id === nearbyZone);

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
  useEffect(() => {
    if (nearby)
      setAnnouncement(
        `Llegaste a la zona ${nearby.number}: ${nearby.label}. Puedes entrar o seguir explorando.`,
      );
  }, [nearby]);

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
      {mode === "third-person" && nearby && (
        <aside
          className="zone-sensor-banner"
          data-sensor-zone={nearby.id}
          style={{ "--zone": nearby.color } as CSSProperties}
          aria-label={`Zona cercana: ${nearby.label}`}
        >
          <span className="sensor-dot" aria-hidden="true" />
          <div>
            <small>SENSOR DE ZONA · {nearby.number}</small>
            <strong>{nearby.label}</strong>
          </div>
          <a className="sensor-cta" href={ZONE_DESTINATIONS[nearby.id]}>
            Abrir {nearby.label}
          </a>
        </aside>
      )}
      {mode === "third-person" && <VirtualJoystick />}
      <div className="scene-toolbar">
        <div className="toolbar-controls">
          <label className="camera-mode">
            Cámara
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value as CameraMode)}
              aria-label="Modo de cámara"
            >
              <option value="orbit">Orbital</option>
              <option value="third-person">Tercera persona</option>
            </select>
          </label>
          <label className="camera-mode lighting-mode">
            Luz
            <select
              value={lighting}
              onChange={(event) =>
                setLighting(event.target.value as LightingPreset)
              }
              aria-label="Ambiente de luz"
            >
              <option value="daylight">Día</option>
              <option value="evening">Atardecer</option>
            </select>
          </label>
          <label className="camera-mode quality-mode">
            Calidad
            <select
              value={quality}
              onChange={(event) => {
                const next = event.target.value as QualityLevel;
                setQuality(next);
                setAnnouncement(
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
            type="button"
            className={`debug-toggle${!muted ? " is-active" : ""}`}
            aria-pressed={!muted}
            data-audio-toggle="true"
            onClick={() => {
              const nextMuted = !muted;
              toggleMuted();
              setAnnouncement(
                nextMuted
                  ? "Sonido espacial silenciado."
                  : "Sonido espacial activado.",
              );
            }}
          >
            {muted ? "Sonido" : "Silenciar"}
          </button>
          <button
            type="button"
            className={`debug-toggle${debugPhysics ? " is-active" : ""}`}
            aria-pressed={debugPhysics}
            onClick={toggleDebugPhysics}
          >
            Ver colliders
          </button>
          {import.meta.env.DEV && (
            <button
              type="button"
              className={`debug-toggle${debugMode ? " is-active" : ""}`}
              aria-pressed={debugMode}
              onClick={() => setDebugMode(!debugMode)}
            >
              Debug 3D
            </button>
          )}
        </div>
        <details className="camera-help">
          <summary id="camera-help">Controles de la cámara</summary>
          <p>
            <strong>Haz tuyo el punto de vista.</strong>
            {mode === "orbit" ? (
              <>
                <span>Arrastra para girar · Rueda o dos dedos para zoom.</span>
                <span>
                  Toca una zona para acercarte; doble clic abre la sección;
                  clic derecho enfoca; Escape vuelve a la vista general.
                </span>
                <span>Teclado: enfoca el mundo y usa flechas, +/− e Inicio.</span>
              </>
            ) : (
              <>
                <span>
                  Enfoca el mundo y usa WASD o flechas para caminar, Shift para
                  correr y Espacio para saltar.
                </span>
                <span>
                  Arrastra en el lienzo o usa Q / E para rotar la cámara (rueda
                  para zoom). En móvil usa la palanca táctil o los destinos HTML.
                </span>
              </>
            )}
          </p>
        </details>
        <Tour
          focus={focus}
          onFocus={setFocus}
          onLeave={() => {
            setFocus(null);
            setAnnouncement("Vista general.");
          }}
        />
        <button
          className="quiet-button"
          onClick={() => {
            resetWorld();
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
