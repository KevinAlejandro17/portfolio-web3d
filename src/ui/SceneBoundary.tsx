import { Component, type ReactNode } from "react";
import Icon from "./Icon";

export function SceneUnavailable({
  message = "Tu navegador no pudo iniciar el mundo 3D.",
}: {
  message?: string;
}) {
  return (
    <div className="scene-message" role="alert">
      <div>
        <span className="failure-symbol">
          <Icon />
        </span>
        <h2>Volvamos a la superficie.</h2>
        <p>{message}</p>
        <p>
          Prueba un navegador con WebGL 2 y aceleración gráfica,
          <br />o vuelve al inicio desde el botón superior.
        </p>
        <a className="quiet-button" href="#lista">
          Abrir portafolio en lista
        </a>
      </div>
    </div>
  );
}

/** Includes lazy import and renderer failures so the HTML navigation stays usable. */
export default class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <SceneUnavailable /> : this.props.children;
  }
}
