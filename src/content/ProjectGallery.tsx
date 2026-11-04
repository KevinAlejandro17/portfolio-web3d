import { useState } from "react";
import { PROJECTS, type ProjectCategory } from "./portfolio";
import { ProjectCard } from "./PortfolioContent";

type Filter = "all" | ProjectCategory;
const FILTERS = [
  { id: "all", label: "Todos" },
  { id: "web", label: "Interfaces web" },
  { id: "3d", label: "Experiencias 3D" },
] as const;
let sessionFilter: Filter = "all";
function readFilter(): Filter {
  try {
    const value = sessionStorage.getItem("w3d-gallery-filter");
    return value === "web" || value === "3d" ? value : sessionFilter;
  } catch {
    return sessionFilter;
  }
}
export default function ProjectGallery() {
  const [filter, setFilter] = useState<Filter>(readFilter);
  const projects = PROJECTS.filter(
    (project) => filter === "all" || project.categories.includes(filter),
  );
  return (
    <>
      <div
        className="gallery-filters"
        role="group"
        aria-label="Filtrar proyectos"
      >
        {FILTERS.map((item) => (
          <button
            key={item.id}
            aria-pressed={filter === item.id}
            onClick={() => {
              sessionFilter = item.id;
              setFilter(item.id);
              try {
                sessionStorage.setItem("w3d-gallery-filter", item.id);
              } catch {
                /* browsing without storage still works */
              }
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p role="status">
        {projects.length}{" "}
        {projects.length === 1
          ? "proyecto disponible"
          : "proyectos disponibles"}
      </p>
      <div className="project-grid">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
      {!projects.length && (
        <p>No hay proyectos verificados en esta categoría.</p>
      )}
    </>
  );
}
