import ContactForm from "./ContactForm";
import Icon from "../ui/Icon";
import {
  CHANNELS,
  PROFILE,
  PROJECTS,
  SKILLS,
  projectHref,
  projectTitle,
  safeExternalUrl,
  textOrPending,
  type Project,
} from "./portfolio";

export function ExternalLink({
  url,
  children,
}: {
  url?: string;
  children: React.ReactNode;
}) {
  const safe = safeExternalUrl(url);
  return safe ? (
    <a className="external-link" href={safe} target="_blank" rel="noopener noreferrer">
      {children} (nueva pestaña)
    </a>
  ) : (
    <span className="pending-channel">{children}: pendiente</span>
  );
}
export function Profile() {
  return (
    <div className="profile-block">
      <p>{PROFILE.introduction}</p>
      <p>{PROFILE.approach}</p>
      <div className="profile-actions">
        <a className="button-link" href="#galeria">
          Conocer mi trabajo
        </a>
        <button className="button-secondary" disabled>
          CV pendiente
        </button>
      </div>
    </div>
  );
}
export function Skills() {
  return (
    <dl className="skills-list">
      {SKILLS.map((skill) => (
        <div className="skill-item" key={skill.title}>
          <dt>{skill.title}</dt>
          <dd>{textOrPending(skill.description)}</dd>
        </div>
      ))}
    </dl>
  );
}
export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="project-card">
      <p className="eyebrow">
        {project.categories.includes("3d") ? "EXPERIENCIA 3D" : "INTERFAZ WEB"}
      </p>
      <h2>{projectTitle(project)}</h2>
      <p className="card-desc">{textOrPending(project.description)}</p>
      <Technologies project={project} />
      <div className="card-actions">
        <a className="card-link" href={projectHref(project.id)}>
          Ver proyecto <Icon />
        </a>
      </div>
      <p className="content-note">{textOrPending(project.result)}</p>
    </article>
  );
}
export function Technologies({ project }: { project: Project }) {
  return project.technologies?.length ? (
    <ul className="tech-list" aria-label="Tecnologías">
      {project.technologies.map((tech) => (
        <li key={tech}>{tech}</li>
      ))}
    </ul>
  ) : (
    <p aria-label="Tecnologías">Tecnologías pendientes.</p>
  );
}
export function Projects() {
  return (
    <div className="project-grid">
      {PROJECTS.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </div>
  );
}
export function ProjectDetail({ project }: { project: Project }) {
  return (
    <div className="detail-layout">
      <div className="detail-main">
        <p className="detail-lead">{textOrPending(project.description)}</p>
        {[
          ["El contexto", project.context],
          ["Participación", project.contribution],
          ["Las decisiones", project.decisions],
          ["Estado del proyecto", project.result],
        ].map(([title, text]) => (
          <section className="detail-block" key={title}>
            <h2>{title}</h2>
            <p>{textOrPending(text)}</p>
          </section>
        ))}
      </div>
      <aside className="detail-meta">
        <h2>Tecnologías</h2>
        <Technologies project={project} />
        <div className="detail-links">
          <p>
            <ExternalLink url={project.repository}>Ver repositorio</ExternalLink>
          </p>
          <p>
            <ExternalLink url={project.demo}>Ver demo</ExternalLink>
          </p>
          <a className="button-link" href="#contacto">
            Conversar sobre este proyecto
          </a>
        </div>
      </aside>
    </div>
  );
}
export function ContactChannels() {
  return (
    <ul className="contact-channels">
      {CHANNELS.map((channel) => (
        <li key={channel.label}>
          <ExternalLink url={channel.url}>
            {channel.label === "GitHub"
              ? "Abrir GitHub de Kevin Abadia"
              : channel.label}
          </ExternalLink>
        </li>
      ))}
    </ul>
  );
}
export function Contact() {
  return (
    <div className="contact-layout">
      <div className="contact-info">
        <h2>Canales directos</h2>
        <p>Puedes consultar mi trabajo y conectar desde mi perfil de GitHub.</p>
        <ContactChannels />
      </div>
      <ContactForm />
    </div>
  );
}
