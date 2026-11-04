import ContactForm from "./ContactForm";
import { Fragment } from "react";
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
    <a href={safe} target="_blank" rel="noopener noreferrer">
      {children} (nueva pestaña)
    </a>
  ) : (
    <span>{children}: pendiente</span>
  );
}
export function Profile() {
  return (
    <>
      <p>{PROFILE.introduction}</p>
      <p>{PROFILE.approach}</p>
      <a href="#galeria">Conocer mi trabajo</a>
      <p>
        <button disabled>CV pendiente</button>
      </p>
    </>
  );
}
export function Skills() {
  return (
    <dl className="skills-list">
      {SKILLS.map((skill) => (
        <Fragment key={skill.title}>
          <dt>{skill.title}</dt>
          <dd>{textOrPending(skill.description)}</dd>
        </Fragment>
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
      <p>{textOrPending(project.description)}</p>
      <Technologies project={project} />
      <a href={projectHref(project.id)}>Ver proyecto</a>
      <p className="content-note">{textOrPending(project.result)}</p>
    </article>
  );
}
export function Technologies({ project }: { project: Project }) {
  return (
    <p aria-label="Tecnologías">
      {project.technologies?.length
        ? project.technologies.join(" · ")
        : "Tecnologías pendientes."}
    </p>
  );
}
export function Projects() {
  return (
    <>
      {PROJECTS.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </>
  );
}
export function ProjectDetail({ project }: { project: Project }) {
  return (
    <>
      <p>{textOrPending(project.description)}</p>
      {[
        ["El contexto", project.context],
        ["Participación", project.contribution],
        ["Las decisiones", project.decisions],
        ["Estado del proyecto", project.result],
      ].map(([title, text]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{textOrPending(text)}</p>
        </section>
      ))}
      <h2>Tecnologías</h2>
      <Technologies project={project} />
      <p>
        <ExternalLink url={project.repository}>Ver repositorio</ExternalLink>
      </p>
      <p>
        <ExternalLink url={project.demo}>Ver demo</ExternalLink>
      </p>
      <a href="#contacto">Conversar sobre este proyecto</a>
    </>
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
    <>
      <p>Puedes consultar mi trabajo y conectar desde mi perfil de GitHub.</p>
      <ContactChannels />
      <ContactForm />
    </>
  );
}
