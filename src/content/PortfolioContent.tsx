import ContactForm from "./ContactForm";
import Icon from "../ui/Icon";
import {
  CHANNELS,
  CONTACT_AVAILABILITY,
  CONTACT_EMAIL,
  PROFILE,
  PROJECTS,
  SKILLS,
  WORK_STYLE,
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
      <p className="profile-intro">{PROFILE.introduction}</p>
      <dl className="profile-details">
        <div>
          <dt>A qué me dedico</dt>
          <dd>
            <p>{PROFILE.work}</p>
            <p>{PROFILE.responsibilities}</p>
          </dd>
        </div>
        <div>
          <dt>Cómo trabajo</dt>
          <dd>{PROFILE.approach}</dd>
        </div>
        <div>
          <dt>Formación</dt>
          <dd>
            {PROFILE.education} {PROFILE.thesis}
          </dd>
        </div>
        <div>
          <dt>Mis próximos pasos</dt>
          <dd>{PROFILE.goals}</dd>
        </div>
        <div>
          <dt>En mi tiempo libre</dt>
          <dd>{PROFILE.interests}</dd>
        </div>
      </dl>
      <div className="profile-actions">
        <a className="button-link" href="#galeria">
          Conocer mi trabajo
        </a>
      </div>
    </div>
  );
}
export function Skills() {
  return (
    <>
      <p className="section-note">{WORK_STYLE}</p>
      <dl className="skills-list">
        {SKILLS.map((skill) => (
          <div className="skill-item" key={skill.title}>
            <dt>{skill.title}</dt>
            <dd>{skill.description}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="project-card">
      {project.kind && <p className="eyebrow">{project.kind}</p>}
      <h2>{projectTitle(project)}</h2>
      <p className="card-desc">{textOrPending(project.description)}</p>
      <Technologies project={project} />
      <div className="card-actions">
        <a className="card-link" href={projectHref(project.id)}
          aria-label={`Ver proyecto ${projectTitle(project)}`}>
          Ver proyecto <Icon />
        </a>
        {project.website && (
          <ExternalLink url={project.website}>Visitar sitio</ExternalLink>
        )}
      </div>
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
  ) : null;
}
export function ProjectPreview({ project }: { project: Project }) {
  const { preview } = project;
  if (!preview) return null;
  return (
    <a className="project-preview" href={preview.src} target="_blank" rel="noopener noreferrer">
      <img {...preview} loading="lazy" />
      <span>Ampliar imagen en otra pestaña <Icon /></span>
    </a>
  );
}
export function ProjectLinks({ project }: { project: Project }) {
  return (
    <>
      {project.website && (
        <p><ExternalLink url={project.website}>Visitar sitio</ExternalLink></p>
      )}
      {project.repository && (
        <p><ExternalLink url={project.repository}>Ver repositorio</ExternalLink></p>
      )}
    </>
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
        <ProjectPreview project={project} />
        {[
          ["El contexto", project.context],
          ["Participación", project.contribution],
          ["Funcionalidades", project.features],
          ["Las decisiones", project.decisions],
          ["Resultado", project.result],
        ].map(([title, text]) => text && (
          <section className="detail-block" key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
      </div>
      <aside className="detail-meta">
        {project.kind && <p className="eyebrow">{project.kind}</p>}
        {!!project.technologies?.length && (
          <>
            <h2>Tecnologías</h2>
            <Technologies project={project} />
          </>
        )}
        <div className="detail-links">
          <ProjectLinks project={project} />
          <a className="button-link" href="#contacto">
            Ver datos de contacto
          </a>
        </div>
      </aside>
    </div>
  );
}
export function ContactChannels() {
  return (
    <>
      <ul className="contact-channels">
        <li>
          <a className="external-link" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
        </li>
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
      <p>{CONTACT_AVAILABILITY}</p>
    </>
  );
}
export function Contact() {
  return (
    <div className="contact-layout">
      <div className="contact-info">
        <h2>Correo y perfiles profesionales</h2>
        <ContactChannels />
      </div>
      <ContactForm />
    </div>
  );
}
