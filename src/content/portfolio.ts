export type ProjectCategory = "web" | "3d";
export interface Project {
  id: string;
  title?: string;
  kind?: string;
  description?: string;
  categories: ProjectCategory[];
  technologies?: string[];
  context?: string;
  contribution?: string;
  features?: string;
  decisions?: string;
  result?: string;
  repository?: string;
  website?: string;
  preview?: { src: string; alt: string; width: number; height: number };
}
// Keep the original portfolio first: the main island's monitor shows its demo.
export const PROJECTS: readonly Project[] = [
  {
    id: "portafolio",
    title: "Portafolio espacial",
    kind: "Experiencia 3D",
    description:
      "Un recorrido en nave por cuatro islas para conocer mi perfil, mis proyectos y las herramientas que uso.",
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
      "Quería que cada visitante pudiera elegir entre explorar un mundo en 3D o ir directamente a la información que busca.",
    decisions:
      "La escena y la vista en lista comparten el contenido. La interfaz HTML funciona de manera independiente del motor 3D.",
    result:
      "Las fichas se pueden consultar incluso en dispositivos sin WebGL.",
    repository: "https://github.com/KevinAlejandro17/portfolio-web3d",
  },
  {
    id: "proyecto-de-grado",
    title: "Gestión curricular y evaluación formativa",
    kind: "Trabajo de grado",
    categories: ["web"],
    description:
      "Actualización de una plataforma educativa para apoyar el seguimiento del aprendizaje en instituciones de educación superior.",
    context:
      "Realicé este trabajo profesional como parte de mi formación en Ingeniería de Sistemas en la Universidad del Valle.",
    contribution:
      "Participé en el análisis de necesidades, el desarrollo de mejoras y la validación de la aplicación con un enfoque en la experiencia docente.",
    result:
      "El proyecto facilita la revisión del progreso académico en relación con los objetivos de cada programa.",
  },
  {
    id: "pizzeria-verona",
    title: "Pizzería Verona",
    kind: "Aplicación web",
    categories: ["web"],
    technologies: ["React", "Django REST Framework"],
    description:
      "Aplicación web con un menú para personalizar pedidos y un panel de gestión para el equipo de la pizzería.",
    context:
      "La carta de Verona combina pizzas de distintos tamaños, ingredientes adicionales y combos. Cada elección puede cambiar el precio del pedido.",
    contribution:
      "Desarrollé la aplicación completa, tanto el menú para los clientes como el panel de gestión. Usé React para la interfaz y Django REST Framework para la API.",
    features:
      "El cliente puede elegir un sabor para cada mitad de la pizza. Desde el panel, el equipo gestiona pedidos y mesas, y registra productos con su categoría, precio, descripción e imagen.",
    website: "https://pizzeriaverona.com.co/",
    preview: {
      src: "/assets/media/verona-formulario.png",
      alt: "Formulario de registro de productos en el panel de Pizzería Verona",
      width: 1340,
      height: 850,
    },
  },
  {
    id: "bloomy",
    title: "Bloomy",
    kind: "Tienda virtual",
    categories: ["web"],
    technologies: ["Shopify"],
    description:
      "Tienda de cosmética coreana en Colombia que permite explorar productos por categoría o por rutina de cuidado facial.",
    context:
      "Quien ya conoce un producto puede buscarlo directamente. Quien quiere armar una rutina puede empezar por su tipo de piel y recorrer los pasos sugeridos.",
    contribution:
      "Desarrollé la tienda completa en Shopify. Organicé la navegación por categorías y conecté cada paso de las rutinas con los productos del catálogo.",
    features:
      "Cada rutina muestra los productos disponibles, el precio conjunto y la opción de agregarlos al carrito. La tienda también permite guardar favoritos y consultar alternativas.",
    website: "https://bloomybeauty.com.co/",
  },
  {
    id: "logistica-aguila",
    title: "Logística Águila",
    kind: "Sitio corporativo",
    categories: ["web"],
    description:
      "Sitio web para cotizar el transporte de mercancías y rastrear envíos en Colombia.",
    context:
      "Logística Águila se dedica al transporte y la distribución de mercancías. El sitio atiende tanto a quienes preparan un envío como a quienes esperan una entrega.",
    contribution:
      "Desarrollé el sitio completo. Desde la página de inicio se puede consultar la cobertura, solicitar una cotización o rastrear un envío por número de guía.",
    website: "https://logisticaaguila.com.co/",
  },
];
export const PROFILE = {
  name: "Kevin Abadia",
  introduction:
    "Soy Kevin Abadia, ingeniero de desarrollo de software. Vivo en Cali, Colombia, y tengo cerca de cuatro años de experiencia profesional.",
  work:
    "Desarrollo aplicaciones web fullstack y móviles. Trabajo en una empresa que crea software para la logística y el transporte de mercancías. También trabajo como independiente en proyectos de gestión educativa.",
  responsibilities:
    "Analizo los requerimientos, defino la arquitectura y elijo las herramientas y los frameworks de cada proyecto. También mantengo módulos, hago pruebas y despliego aplicaciones en contenedores para distintos clientes.",
  approach:
    "Me gusta aprender a usar nuevas tecnologías. Cuando una herramienta me ahorra tiempo, lo aprovecho para entender mejor la lógica del negocio, optimizar los sistemas y proponer mejoras técnicas y funcionales.",
  education:
    "Curso el último semestre de Ingeniería de Sistemas en la Universidad del Valle.",
  thesis:
    "Mi trabajo de grado se centró en mejorar una aplicación de gestión curricular y evaluación formativa para instituciones de educación superior.",
  goals:
    "Quiero graduarme y aprender a usar mejor la inteligencia artificial para agilizar mi trabajo. A mediano plazo, me interesa integrar la IA de forma sistemática en cada etapa del desarrollo y especializarme en ciberseguridad aplicada al desarrollo y las pruebas de aplicaciones web.",
  interests:
    "Disfruto jugar videojuegos, escuchar música, ver películas y series, y pasar tiempo con mi familia y amigos.",
};
const development = [
  {
    title: "Lenguajes de programación",
    description:
      "Python y JavaScript (avanzado), TypeScript y SQL (intermedio), Java y C++ (básico).",
  },
  {
    title: "Backend",
    description: "Desarrollo el backend de mis aplicaciones en Python con Django y FastAPI.",
  },
  {
    title: "Frontend",
    description:
      "Trabajo con React, Vite y Tailwind CSS. Uso Zustand para gestionar el estado de la aplicación.",
  },
  {
    title: "Desarrollo móvil",
    description: "Desarrollo aplicaciones móviles con Flutter.",
  },
  {
    title: "Bases de datos",
    description: "Trabajo principalmente con PostgreSQL y Oracle.",
  },
];
const portfolio3D = {
  title: "Experiencia 3D",
  description:
    "En este portafolio uso Three.js, React Three Fiber, Drei y Rapier para la escena, los controles y la física.",
};
export const WORK_STYLE =
  "Trabajo con autonomía e iniciativa. Valoro el pensamiento crítico y la comunicación en equipo. El aprendizaje continuo me ayuda a adaptarme a nuevas tecnologías.";
const workflow = [
  {
    title: "Docker",
    description:
      "Creo imágenes, configuro servicios con Docker Compose y gestiono el despliegue de contenedores en producción.",
  },
  {
    title: "AWS",
    description: "He trabajado con EC2, S3, RDS, Lambda, ECS, ECR y CloudWatch.",
  },
  {
    title: "Seguridad web",
    description:
      "Conocimientos básicos de OWASP, autenticación, autorización, gestión de permisos, protección de datos y pruebas de seguridad.",
  },
  {
    title: "Desarrollo asistido por IA",
    description: "Uso Codex y Claude Code en mi flujo de desarrollo y Playwright para las pruebas automatizadas.",
  },
  {
    title: "Trabajo en equipo",
    description: "Uso GitHub y GitLab para el control de versiones y Jira para organizar las tareas del equipo.",
  },
  {
    title: "Idiomas",
    description: "Español nativo e inglés intermedio.",
  },
];
export const SKILLS = [...development, portfolio3D, ...workflow];

// The three objects in the skills room share the reading view's content.
export const SKILL_EXHIBITS = [
  {
    id: "web",
    title: "Web y móvil",
    description: "Desarrollo aplicaciones con Python, JavaScript, React y Flutter.",
    topics: development,
  },
  { id: "3d", ...portfolio3D, topics: [] },
  {
    id: "design",
    title: "Cómo trabajo",
    description: WORK_STYLE,
    topics: workflow,
  },
] as const;
export const CHANNELS = [
  { label: "GitHub", url: "https://github.com/KevinAlejandro17" },
  { label: "LinkedIn", url: "https://www.linkedin.com/in/kevin-alejandro-abadia" },
] as const;
export const CONTACT_EMAIL = "kevin.abadia@correounivalle.edu.co";
export const CONTACT_AVAILABILITY =
  "Actualmente no estoy disponible para ofertas laborales, proyectos freelance ni colaboraciones.";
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
