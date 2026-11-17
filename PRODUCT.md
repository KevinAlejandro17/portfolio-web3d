# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: professors and evaluators reviewing the project as academic work (sprints tracked in Jira, W3D tasks). They open the portfolio to assess what was built and how, often on a desktop, comparing it against the sprint criteria in `docs/design-v2.md`.

## Product Purpose

A personal portfolio for Kevin Abadia presented as a small 3D world with four zones (Sobre mí, Proyectos, Habilidades, Contacto), with an HTML reading path (Vista en lista) that works without WebGL. Success: the evaluator leaves knowing Kevin is a complete fullstack web developer; the 3D world is a proof of craft, not the whole message.

## Positioning

Kevin Abadia, desarrollador web fullstack. The portfolio itself is the evidence: a navigable 3D scene built on a separate, accessible HTML layer that shares the same destinations.

## Operating Context

- Routes: `#bienvenida`, `#exploracion`, `#mapa`, `#galeria`, `#detalle/{id}`, `#sobre-mi`, `#lista` (with `/perfil`, `/proyectos`, `/habilidades`, `/contacto`), `#contacto`.
- Camera controls in the world: drag and wheel; touch one finger / two-finger zoom; keyboard arrows, +/− and Home.
- Wireframes deployed at https://portfolio-web-3d.netlify.app/.

## Capabilities and Constraints

- Stack: React 19, Vite, TypeScript, Three.js, React Three Fiber, Drei, Rapier.
- The list view must remain reachable even if WebGL fails.
- Zone colors are not fixed: a new visual direction may change them, and the 3D scene follows.
- Undecided: LinkedIn, email address and CV are pending; the contact form simulates sending.

## Evidence on Hand

- One verified project: "Portafolio espacial" (this repository, https://github.com/KevinAlejandro17/portfolio-web3d), in development.
- GitHub profile: https://github.com/KevinAlejandro17.
- No testimonials, clients, metrics or other projects exist yet; do not invent them. Atlas examples `panel` and `agenda` are not real work.

## Product Principles

- Say plainly who Kevin is and what he does before asking anyone to explore.
- The 3D world is optional: every destination has a direct HTML path.
- Show fullstack range with real work only; mark what is pending instead of filling it.
- Navigation never requires orbiting or dragging.

## Accessibility & Inclusion

Visible focus, focused headings on navigation, announced states for filters and forms, and a no-WebGL reading path (from `docs/design-v2.md`).
