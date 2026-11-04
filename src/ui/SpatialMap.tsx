import { ZONES, INITIAL_CAMERA } from "../scene/world";
import { ZONE_DESTINATIONS } from "./routes";

const directions = ["Noroeste", "Noreste", "Suroeste", "Sureste"];
export default function SpatialMap() {
  return (
    <>
      <p>
        La plaza central orienta el recorrido. Puedes entrar directamente a
        cualquier zona; el orden es una sugerencia.
      </p>
      <nav className="spatial-map" aria-label="Zonas del mapa">
        {ZONES.map((zone, i) => (
          <a
            key={zone.id}
            href={ZONE_DESTINATIONS[zone.id]}
            style={{ borderColor: zone.color }}
          >
            <strong>
              {zone.number} / {zone.label}
            </strong>
            <span>{directions[i]}</span>
          </a>
        ))}
        <p className="map-plaza">Plaza central · punto de referencia</p>
        <p className="map-entry">Entrada desde el sur</p>
      </nav>
      <details className="spatial-data">
        <summary>Datos espaciales del blockout</summary>
        <dl>
          {ZONES.map((zone) => (
            <div key={zone.id}>
              <dt>{zone.label}</dt>
              <dd>
                x = {zone.position[0]} · z = {zone.position[2]}
              </dd>
            </div>
          ))}
          <dt>Cámara inicial</dt>
          <dd>({INITIAL_CAMERA.join(", ")})</dd>
        </dl>
      </details>
    </>
  );
}
