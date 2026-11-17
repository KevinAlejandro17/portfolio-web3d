import type { View } from "./routes";

export default function SiteNavigation({ current }: { current?: View }) {
  return (
    <nav className="site-nav" aria-label="Navegación del portafolio">
      {(
        [
          ["galeria", "Proyectos"],
          ["sobre-mi", "Sobre mí"],
          ["contacto", "Contacto"],
          ["lista", "Vista en lista"],
        ] as const
      ).filter(([id]) => current !== "bienvenida" || id !== "lista").map(([id, label]) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={current === id ? "page" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
