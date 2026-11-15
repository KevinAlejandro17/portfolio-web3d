import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { ZONES } from "../scene/world";
import { ZONE_DESTINATIONS } from "./routes";
import SiteNavigation from "./SiteNavigation";

export default function SceneOverlay({
  onBack,
  onReset,
}: {
  onBack: () => void;
  onReset: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    document.title = "El mundo de Kevin · Portafolio 3D";
    title.current?.focus();
  }, []);
  return (
    <>
      <header className="scene-header">
        <div>
          <p className="eyebrow">PORTAFOLIO / VISTA GENERAL</p>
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
            <li key={zone.id}>
              <a href={ZONE_DESTINATIONS[zone.id]}>
                <span style={{ background: zone.color }} />
                {zone.number} / {zone.label}
              </a>
            </li>
          ))}
        </ol>
        <a href="#mapa">Ver mapa</a>
        <span>Primer recorrido · Espacio en construcción</span>
      </aside>
      <div className="scene-toolbar">
        <details className="camera-help">
          <summary id="camera-help">Controles de la cámara</summary>
          <p>
            <strong>Haz tuyo el punto de vista.</strong>
            <span>Arrastra para girar · Rueda o dos dedos para zoom.</span>
            <span>Teclado: enfoca el mundo y usa flechas, +/− e Inicio.</span>
          </p>
        </details>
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
