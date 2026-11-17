export type ZoneId = "about" | "projects" | "skills" | "contact";
export interface Zone {
  id: ZoneId;
  number: string;
  label: string;
  color: string;
  /** One-line teaser shown on the guided tour card. */
  tagline: string;
  position: [number, number, number];
}

// Shared by the blockout and its HTML labels; the spatial map lives in docs/.
export const ZONES: readonly Zone[] = [
  {
    id: "about",
    number: "01",
    label: "Sobre mí",
    color: "#6a9e8d",
    tagline: "Quién soy, cómo trabajo y qué me mueve a construir.",
    position: [-3.3, 0, -2.5],
  },
  {
    id: "projects",
    number: "02",
    label: "Proyectos",
    color: "#738fba",
    tagline: "Una galería de proyectos con su contexto y resultados.",
    position: [3.1, 0, -2.5],
  },
  {
    id: "skills",
    number: "03",
    label: "Habilidades",
    color: "#d89477",
    tagline: "Lenguajes y herramientas con los que doy forma a las ideas.",
    position: [-3.3, 0, 2.7],
  },
  {
    id: "contact",
    number: "04",
    label: "Contacto",
    color: "#d9ba71",
    tagline: "Escríbeme y conversemos sobre tu próxima idea.",
    position: [3.1, 0, 2.7],
  },
];

export const INITIAL_CAMERA: [number, number, number] = [12, 11, 15];
export const CAMERA_TARGET: [number, number, number] = [0, 0.6, 0];
