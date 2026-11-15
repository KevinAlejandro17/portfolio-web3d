export type ProjectCategory = "web" | "3d";
export interface Project {
  id: string;
  title?: string;
  description?: string;
  categories: ProjectCategory[];
  technologies?: string[];
  context?: string;
  contribution?: string;
  decisions?: string;
  result?: string;
  repository?: string;
  demo?: string;
}
// Sources: README, package.json, docs/design-v2.md and the public repository.
// Atlas examples panel/agenda are intentionally excluded: they are not verified work.
export const PROJECTS: readonly Project[] = [
  {
    id: "portafolio",
    title: "Portafolio espacial",
    description:
      "Un mundo para presentar trabajo y habilidades mediante cuatro zonas y una lectura HTML independiente.",
    categories: ["web", "3d"],
    technologies: [
      "React",
      "TypeScript",
      "Three.js",
      "React Three Fiber",
      "Drei",
      "Rapier",
    ],
    context:
      "Presentar el perfil y el trabajo mediante un mundo con cuatro zonas y una alternativa de lectura directa.",
    contribution:
      "Repositorio de Kevin Abadia. La participación individual ampliada está pendiente de documentar.",
    decisions:
      "Separar la interfaz HTML del renderizador 3D, compartir destinos y conservar la navegación si falla WebGL.",
    result:
      "En desarrollo. Modelos originales, navegación accesible e interactividad; integración del Sprint 3 pendiente de revisión.",
    repository: "https://github.com/KevinAlejandro17/portfolio-web3d",
  },
];
export const PROFILE = {
  name: "Kevin Abadia",
  introduction:
    "Soy Kevin Abadia. Estoy construyendo una experiencia espacial con React, TypeScript y Three.js, con formas directas de consultar el contenido.",
  approach:
    "Este portafolio combina un recorrido 3D y contenido HTML accesible. La trayectoria ampliada y el CV están pendientes de incorporar.",
};
export const SKILLS = [
  {
    title: "Interfaz web",
    description: "React y TypeScript en la base de este portafolio.",
  },
  {
    title: "Experiencia 3D",
    description:
      "Three.js, React Three Fiber, Drei y Rapier para la escena, sus controles y físicas.",
  },
  {
    title: "Diseño del recorrido",
    description: "Wireframes, orientación espacial y navegación HTML.",
  },
];
export const CHANNELS = [
  { label: "GitHub", url: "https://github.com/KevinAlejandro17" },
  { label: "LinkedIn", url: undefined },
  { label: "Correo", url: undefined },
];
export const projectTitle = (project?: Project) =>
  project?.title?.trim() || "Proyecto sin título";
export const textOrPending = (text?: string) =>
  text?.trim() || "Información pendiente.";
export function safeExternalUrl(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}
export const projectHref = (id: string) => `#detalle/${encodeURIComponent(id)}`;
