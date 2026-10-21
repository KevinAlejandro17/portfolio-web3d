import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { ZONES } from "../scene/world";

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
        <button className="quiet-button" onClick={onBack}>
          Volver al inicio <Icon />
        </button>
      </header>
      <aside className="scene-legend" aria-label="Mapa de zonas">
        <p>CUATRO PARADAS</p>
        <ol>
          {ZONES.map((zone) => (
            <li key={zone.id}>
              <span style={{ background: zone.color }} />
              {zone.number} / {zone.label}
            </li>
          ))}
        </ol>
        <span>Primer recorrido · Espacio en construcción</span>
      </aside>
      <div className="scene-toolbar">
        <p id="camera-help">
          <strong>Haz tuyo el punto de vista.</strong>
          <span>Arrastra para girar · Rueda o dos dedos para zoom.</span>
          <span>Teclado: enfoca el mundo y usa flechas, +/− e Inicio.</span>
        </p>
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
