import { Component, Suspense, useEffect, useRef, type ReactNode } from "react";
import { Float, Image, Svg, Text, useTexture, useVideoTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { Group } from "three";
import {
  CHANNELS,
  PROFILE,
  PROJECTS,
  SKILLS,
  projectHref,
  projectTitle,
  safeExternalUrl,
} from "../content/portfolio";
import {
  FONT_SDF_BOLD_URL,
  FONT_SDF_URL,
  PORTAL_EMBLEM_URL,
  PORTFOLIO_VIDEO_URL,
  PROJECT_PREVIEW_URL,
} from "./assets";
import InteractiveDestination from "./InteractiveDestination";
import { usePortfolioStore } from "./store";
import { prefersReducedMotion } from "./world";

const ABOUT_COLUMNS = [
  {
    id: "about:perfil",
    title: "Perfil",
    position: [-2.35, 0.08, -0.25] as [number, number, number],
    detail: PROFILE.introduction,
  },
  {
    id: "about:enfoque",
    title: "Enfoque",
    position: [2.35, 0.08, -0.25] as [number, number, number],
    detail: PROFILE.approach,
  },
  {
    id: "about:arquitectura",
    title: "Arquitectura",
    position: [2.1, 0.08, 1.65] as [number, number, number],
    detail:
      "Recorrido 3D en React Three Fiber acompañado de una lectura HTML directa sin depender de WebGL.",
  },
] as const;

export function AboutPavilion({
  activeZone,
  children,
}: {
  activeZone: boolean;
  children: React.ReactNode;
}) {
  const activeProp = usePortfolioStore((s) => s.activeProp);
  const setActiveProp = usePortfolioStore((s) => s.setActiveProp);
  const toggle = (id: string) =>
    setActiveProp(activeProp === id ? null : id);

  return (
    <group name="pavilion-about">
      {/* Stepped circular podium for the main 3.0m avatar */}
      <group position={[0, 0.08, -0.65]}>
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.25, 1.38, 0.18, 36]} />
          <meshLambertMaterial color="#e7ebdf" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.185, 0]}>
          <ringGeometry args={[1.05, 1.22, 36]} />
          <meshLambertMaterial color="#6a9e8d" />
        </mesh>
        <group position={[0, 0.18, 0]} scale={1.35}>
          {children}
        </group>
      </group>

      {/* Interactive lectern */}
      <group position={[-1.65, 0.08, 1.65]}>
        <InteractiveDestination
          active={activeProp === "about:atril"}
          onActivate={() => toggle("about:atril")}
          onClose={() => setActiveProp(null)}
          label="Atril de Kevin Abadia"
          subtitle="01 · PERFIL VERIFICADO"
          detailText={PROFILE.introduction}
          ctaLabel="Abrir Sobre mí"
          ctaHref="#sobre-mi"
          color="#6a9e8d"
          ringRadius={0.82}
          htmlPosition={[0, 2.25, 0]}
        >
          <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.16, 0.72]} />
            <meshLambertMaterial color="#d9cfba" />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <boxGeometry args={[0.22, 1.32, 0.22]} />
            <meshLambertMaterial color="#193b36" />
          </mesh>
          <group position={[0, 1.5, 0.06]} rotation={[-0.36, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.25, 0.78, 0.1]} />
              <meshLambertMaterial color="#193b36" />
            </mesh>
            <mesh position={[0, 0, 0.06]}>
              <boxGeometry args={[1.1, 0.64, 0.03]} />
              <meshLambertMaterial color="#fdfcf7" />
            </mesh>
            <Suspense fallback={null}>
              <Text
                font={FONT_SDF_BOLD_URL}
                fontSize={0.11}
                color="#193b36"
                maxWidth={0.95}
                textAlign="center"
                position={[0, 0.06, 0.085]}
              >
                {"Kevin Abadia\nDesarrollador Web"}
              </Text>
              <Text
                font={FONT_SDF_URL}
                fontSize={0.075}
                color="#465a4f"
                position={[0, -0.17, 0.085]}
              >
                Clic para leer perfil
              </Text>
            </Suspense>
          </group>
        </InteractiveDestination>
      </group>

      {/* 3 clickable profile columns */}
      {ABOUT_COLUMNS.map((col) => {
        const isSelected = activeProp === col.id;
        return (
          <group key={col.id} position={col.position}>
            <InteractiveDestination
              active={isSelected}
              onActivate={() => toggle(col.id)}
              onClose={() => setActiveProp(null)}
              label={col.title}
              subtitle="01 · SOBRE MÍ"
              detailText={col.detail}
              ctaLabel="Ver perfil completo"
              ctaHref="#sobre-mi"
              color="#6a9e8d"
              ringRadius={0.78}
              htmlPosition={[0, 2.55, 0]}
            >
              <mesh position={[0, 0.1, 0]} receiveShadow>
                <boxGeometry args={[0.92, 0.2, 0.92]} />
                <meshLambertMaterial color="#d9cfba" />
              </mesh>
              <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.66, 1.7, 0.42]} />
                <meshLambertMaterial
                  color={isSelected || activeZone ? "#2d5548" : "#193b36"}
                />
              </mesh>
              <mesh position={[0, 1.98, 0]}>
                <boxGeometry args={[0.74, 0.16, 0.5]} />
                <meshLambertMaterial
                  color="#6a9e8d"
                  emissive="#6a9e8d"
                  emissiveIntensity={isSelected ? 0.55 : 0.18}
                />
              </mesh>
              <Suspense fallback={null}>
                <Text
                  font={FONT_SDF_BOLD_URL}
                  fontSize={0.135}
                  color="#faf8f1"
                  maxWidth={0.58}
                  textAlign="center"
                  position={[0, 1.35, 0.23]}
                >
                  {col.title}
                </Text>
                <Text
                  font={FONT_SDF_URL}
                  fontSize={0.08}
                  color="#d8e6de"
                  position={[0, 0.95, 0.23]}
                >
                  Clic · detalle
                </Text>
              </Suspense>
            </InteractiveDestination>
          </group>
        );
      })}
    </group>
  );
}

class VideoTextureBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ProjectVideoLayer() {
  const { gl } = useThree();
  const texture = useVideoTexture(PORTFOLIO_VIDEO_URL, {
    start: true,
    muted: true,
    loop: true,
    playsInline: true,
  });

  useEffect(() => {
    gl.domElement.dataset.videoTexture = "ready";
    return () => {
      delete gl.domElement.dataset.videoTexture;
    };
  }, [gl]);

  return (
    <mesh name="projects-video-screen" position={[0, 1.44, 0.082]}>
      <planeGeometry args={[2.36, 1.46]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

const PROJECT = PROJECTS[0];
const PROJECT_PEDESTALS = [
  {
    id: "projects:contexto",
    title: "Contexto",
    position: [-2.25, 0.08, 1.95] as [number, number, number],
    detail: PROJECT.context || "Contexto pendiente.",
    ctaLabel: "Abrir detalle",
    ctaHref: projectHref(PROJECT.id),
    external: false,
  },
  {
    id: "projects:stack",
    title: "Stack",
    position: [0, 0.08, 2.2] as [number, number, number],
    detail: (PROJECT.technologies || []).join(" · "),
    ctaLabel: "Ver galería",
    ctaHref: "#galeria",
    external: false,
  },
  {
    id: "projects:repositorio",
    title: "Repositorio",
    position: [2.25, 0.08, 1.95] as [number, number, number],
    detail: "Código fuente en github.com/KevinAlejandro17/portfolio-web3d.",
    ctaLabel: "Ver repositorio",
    ctaHref: safeExternalUrl(PROJECT.repository),
    external: true,
  },
] as const;

export function ProjectsPavilion({
  children,
}: {
  children: React.ReactNode;
}) {
  const activeProp = usePortfolioStore((s) => s.activeProp);
  const setActiveProp = usePortfolioStore((s) => s.setActiveProp);
  const toggle = (id: string) =>
    setActiveProp(activeProp === id ? null : id);
  const title = projectTitle(PROJECT);

  useEffect(() => {
    useTexture.preload(PROJECT_PREVIEW_URL);
  }, []);

  const fallbackScreen = (
    <Suspense fallback={null}>
      <Image
        url={PROJECT_PREVIEW_URL}
        scale={[2.36, 1.46]}
        position={[0, 1.44, 0.078]}
        toneMapped={false}
      />
    </Suspense>
  );

  return (
    <group name="pavilion-projects">
      {/* Main GLB gallery enlarged 1.4x behind the showcase display */}
      <InteractiveDestination
        href={projectHref(PROJECT.id)}
        label={title}
        number="02"
        color="#738fba"
        ringRadius={1.95}
        htmlPosition={[0, 3.0, -1.2]}
      >
        <group position={[0, 0.08, -1.25]} scale={1.36}>
          {children}
        </group>
      </InteractiveDestination>

      {/* Large 2.4m x 1.5m editorial screen: local VideoTexture with PNG <Image> fallback */}
      <group position={[0.15, 0.08, 0.55]}>
        <InteractiveDestination
          href={projectHref(PROJECT.id)}
          label={`${title} · Abrir`}
          number="02"
          color="#738fba"
          ringRadius={1.55}
          htmlPosition={[0, 2.55, 0]}
        >
          {[-0.85, 0.85].map((x) => (
            <mesh key={x} position={[x, 0.45, 0]} castShadow>
              <boxGeometry args={[0.14, 0.9, 0.14]} />
              <meshStandardMaterial color="#d9ba71" roughness={0.3} metalness={0.62} />
            </mesh>
          ))}
          <mesh position={[0, 1.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.56, 1.66, 0.12]} />
            <meshLambertMaterial color="#193b36" />
          </mesh>
          <mesh position={[0, 1.44, 0.068]}>
            <planeGeometry args={[2.4, 1.5]} />
            <meshLambertMaterial color="#f3f0e8" />
          </mesh>
          <VideoTextureBoundary>
            <Suspense fallback={fallbackScreen}>
              <ProjectVideoLayer />
            </Suspense>
          </VideoTextureBoundary>
        </InteractiveDestination>
      </group>

      {/* Sculpted local <Svg> emblem medallion beside the main screen */}
      <group position={[-2.1, 0.08, 0.35]} rotation={[0, 0.28, 0]}>
        <InteractiveDestination
          href={projectHref(PROJECT.id)}
          label="Emblema Atlas 3D"
          number="02"
          color="#738fba"
          ringRadius={0.82}
          htmlPosition={[0, 2.3, 0]}
        >
          <mesh position={[0, 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 1.2, 12]} />
            <meshLambertMaterial color="#193b36" />
          </mesh>
          <mesh position={[0, 1.45, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.66, 0.66, 0.1, 24]} />
            <meshLambertMaterial color="#faf8f1" />
          </mesh>
          <Suspense fallback={null}>
            <Svg
              src={PORTAL_EMBLEM_URL}
              scale={0.0085}
              position={[-0.51, 1.96, 0.065]}
              fillMeshProps={{ raycast: () => {} }}
              strokeMeshProps={{ raycast: () => {} }}
            />
            <Text
              font={FONT_SDF_BOLD_URL}
              fontSize={0.11}
              color="#193b36"
              position={[0, 0.68, 0.13]}
            >
              Portafolio espacial
            </Text>
          </Suspense>
        </InteractiveDestination>
      </group>

      {/* 3 clickable project pedestals: Contexto, Stack, Repositorio */}
      {PROJECT_PEDESTALS.map((ped) => {
        const isSelected = activeProp === ped.id;
        return (
          <group key={ped.id} position={ped.position}>
            <InteractiveDestination
              active={isSelected}
              onActivate={() => toggle(ped.id)}
              onClose={() => setActiveProp(null)}
              label={ped.title}
              subtitle="02 · PORTAFOLIO ESPACIAL"
              detailText={ped.detail}
              ctaLabel={ped.ctaLabel}
              ctaHref={ped.ctaHref}
              external={ped.external}
              color="#738fba"
              ringRadius={0.75}
              htmlPosition={[0, 2.25, 0]}
            >
              <mesh position={[0, 0.1, 0]} receiveShadow>
                <cylinderGeometry args={[0.48, 0.56, 0.2, 16]} />
                <meshLambertMaterial color="#d9cfba" />
              </mesh>
              <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.62, 1.05, 0.52]} />
                <meshLambertMaterial color="#193b36" />
              </mesh>
              <mesh position={[0, 1.3, 0]} rotation={[-0.25, 0, 0]}>
                <boxGeometry args={[0.78, 0.34, 0.56]} />
                <meshLambertMaterial
                  color="#738fba"
                  emissive="#738fba"
                  emissiveIntensity={isSelected ? 0.45 : 0.14}
                />
              </mesh>
              <Suspense fallback={null}>
                <Text
                  font={FONT_SDF_BOLD_URL}
                  fontSize={0.13}
                  color="#faf8f1"
                  position={[0, 1.32, 0.31]}
                  rotation={[-0.25, 0, 0]}
                >
                  {ped.title}
                </Text>
                <Text
                  font={FONT_SDF_URL}
                  fontSize={0.085}
                  color="#cfd8e8"
                  position={[0, 0.78, 0.28]}
                >
                  Clic · ver
                </Text>
              </Suspense>
            </InteractiveDestination>
          </group>
        );
      })}
    </group>
  );
}

const SKILL_PILLARS = [
  {
    id: "skills:web",
    skill: SKILLS[0],
    position: [-2.3, 0.08, 1.25] as [number, number, number],
  },
  {
    id: "skills:3d",
    skill: SKILLS[1],
    position: [0, 0.08, 2.0] as [number, number, number],
  },
  {
    id: "skills:design",
    skill: SKILLS[2],
    position: [2.3, 0.08, 1.25] as [number, number, number],
  },
] as const;

function SkillOrbPillar({
  item,
  selected,
  onSelect,
  onClose,
}: {
  item: (typeof SKILL_PILLARS)[number];
  selected: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const orb = useRef<Group>(null);
  const reducedMotion = prefersReducedMotion();

  useFrame((_, delta) => {
    if (!orb.current || reducedMotion) return;
    orb.current.rotation.y += delta * (selected ? 2.6 : 0.75);
    orb.current.rotation.x += delta * (selected ? 0.9 : 0.2);
  });

  return (
    <group position={item.position}>
      <InteractiveDestination
        active={selected}
        onActivate={onSelect}
        onClose={onClose}
        label={item.skill.title}
        subtitle="03 · HABILIDAD VERIFICADA"
        detailText={item.skill.description}
        ctaLabel="Ver habilidades"
        ctaHref="#lista/habilidades"
        color="#d89477"
        ringRadius={0.82}
        htmlPosition={[0, 2.85, 0]}
      >
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <cylinderGeometry args={[0.56, 0.66, 0.2, 20]} />
          <meshLambertMaterial color="#d9cfba" />
        </mesh>
        <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.44, 0.96, 16]} />
          <meshLambertMaterial color="#193b36" />
        </mesh>
        <Suspense fallback={null}>
          <Text
            font={FONT_SDF_BOLD_URL}
            fontSize={0.125}
            color="#faf8f1"
            maxWidth={0.85}
            textAlign="center"
            position={[0, 0.72, 0.43]}
          >
            {item.skill.title}
          </Text>
        </Suspense>
        <group position={[0, 1.88, 0]}>
          <Float
            enabled={!reducedMotion}
            speed={selected ? 3.2 : 1.7}
            rotationIntensity={0.35}
            floatIntensity={0.45}
            floatingRange={[-0.08, 0.08]}
          >
            <group ref={orb}>
              <mesh castShadow>
                <icosahedronGeometry args={[0.38, 1]} />
                <meshStandardMaterial
                  color="#d89477"
                  emissive="#d89477"
                  emissiveIntensity={selected ? 0.65 : 0.22}
                  roughness={0.35}
                  metalness={0.2}
                />
              </mesh>
              <mesh rotation={[Math.PI / 3, 0, 0]}>
                <torusGeometry args={[0.58, 0.045, 10, 32]} />
                <meshStandardMaterial
                  color="#d9ba71"
                  emissive="#d89477"
                  emissiveIntensity={selected ? 0.45 : 0.1}
                  roughness={0.28}
                  metalness={0.68}
                />
              </mesh>
            </group>
          </Float>
        </group>
      </InteractiveDestination>
    </group>
  );
}

export function SkillsPavilion({
  children,
}: {
  children: React.ReactNode;
}) {
  const activeProp = usePortfolioStore((s) => s.activeProp);
  const setActiveProp = usePortfolioStore((s) => s.setActiveProp);

  return (
    <group name="pavilion-skills">
      {/* Enlarged copper Matcap kinetic sculpture */}
      <group position={[0, 0.08, -0.75]} scale={1.4}>
        {children}
      </group>
      {/* 3 floating interactive skill orbs matching SKILLS in portfolio.ts */}
      {SKILL_PILLARS.map((item) => (
        <SkillOrbPillar
          key={item.id}
          item={item}
          selected={activeProp === item.id}
          onSelect={() =>
            setActiveProp(activeProp === item.id ? null : item.id)
          }
          onClose={() => setActiveProp(null)}
        />
      ))}
    </group>
  );
}

export function ContactPavilion({
  children,
}: {
  children: React.ReactNode;
}) {
  const activeProp = usePortfolioStore((s) => s.activeProp);
  const setActiveProp = usePortfolioStore((s) => s.setActiveProp);
  const envelopeFlap = useRef<Group>(null);
  const reducedMotion = prefersReducedMotion();

  useFrame(({ clock }) => {
    if (!envelopeFlap.current) return;
    const open = activeProp === "contact:mailbox";
    const targetRot = open ? -0.95 : 0;
    envelopeFlap.current.rotation.x +=
      (targetRot - envelopeFlap.current.rotation.x) * 0.14;
    if (!reducedMotion && open) {
      envelopeFlap.current.position.y =
        1.52 + Math.sin(clock.elapsedTime * 5) * 0.04;
    } else {
      envelopeFlap.current.position.y = 1.52;
    }
  });

  const githubUrl = safeExternalUrl(CHANNELS[0]?.url);

  return (
    <group name="pavilion-contact">
      {/* Enlarged contact pavilion GLB */}
      <group position={[0, 0.08, -0.8]} scale={1.4}>
        {children}
      </group>

      {/* Large interactive mailbox / animated envelope */}
      <group position={[-1.55, 0.08, 1.5]}>
        <InteractiveDestination
          active={activeProp === "contact:mailbox"}
          onActivate={() =>
            setActiveProp(
              activeProp === "contact:mailbox" ? null : "contact:mailbox",
            )
          }
          onClose={() => setActiveProp(null)}
          label="Buzón de contacto"
          subtitle="04 · ESCRIBIR A KEVIN"
          detailText="Consulta los canales verificados o prueba el formulario accesible en la vista de Contacto."
          ctaLabel="Ir a Contacto"
          ctaHref="#contacto"
          color="#d9ba71"
          ringRadius={0.92}
          htmlPosition={[0, 2.55, 0]}
        >
          <mesh position={[0, 0.1, 0]} receiveShadow>
            <cylinderGeometry args={[0.45, 0.54, 0.2, 16]} />
            <meshLambertMaterial color="#d9cfba" />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow>
            <boxGeometry args={[0.24, 1.0, 0.24]} />
            <meshLambertMaterial color="#193b36" />
          </mesh>
          <mesh position={[0, 1.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.38, 0.88, 0.56]} />
            <meshStandardMaterial color="#d9ba71" roughness={0.42} metalness={0.28} />
          </mesh>
          <mesh position={[0, 1.38, 0.3]}>
            <boxGeometry args={[1.12, 0.66, 0.05]} />
            <meshLambertMaterial color="#faf8f1" />
          </mesh>
          <group ref={envelopeFlap} position={[0, 1.52, 0.33]}>
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[1.08, 0.36, 0.04]} />
              <meshLambertMaterial color="#efe7d2" />
            </mesh>
            <mesh position={[0, -0.04, 0.03]}>
              <cylinderGeometry args={[0.11, 0.11, 0.04, 16]} />
              <meshLambertMaterial color="#b55e3d" />
            </mesh>
          </group>
          <Suspense fallback={null}>
            <Text
              font={FONT_SDF_BOLD_URL}
              fontSize={0.115}
              color="#193b36"
              position={[0, 1.24, 0.34]}
            >
              Mensaje · Contacto
            </Text>
          </Suspense>
        </InteractiveDestination>
      </group>

      {/* Channels signpost totem */}
      <group position={[1.7, 0.08, 1.45]}>
        <InteractiveDestination
          active={activeProp === "contact:totem"}
          onActivate={() =>
            setActiveProp(
              activeProp === "contact:totem" ? null : "contact:totem",
            )
          }
          onClose={() => setActiveProp(null)}
          label="Canales de Kevin"
          subtitle="04 · CANALES DIRECTOS"
          detailText="GitHub: KevinAlejandro17 (activo) · LinkedIn: pendiente · Correo: pendiente."
          ctaLabel="Abrir GitHub"
          ctaHref={githubUrl}
          external
          color="#d9ba71"
          ringRadius={0.88}
          htmlPosition={[0, 2.85, 0]}
        >
          <mesh position={[0, 0.1, 0]} receiveShadow>
            <cylinderGeometry args={[0.42, 0.52, 0.2, 16]} />
            <meshLambertMaterial color="#d9cfba" />
          </mesh>
          <mesh position={[0, 1.38, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.13, 2.45, 12]} />
            <meshLambertMaterial color="#193b36" />
          </mesh>
          <mesh position={[0, 2.68, 0]}>
            <octahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#d9ba71" roughness={0.28} metalness={0.65} />
          </mesh>
          {/* Blade 1: GitHub */}
          <group position={[0.1, 2.24, 0.08]} rotation={[0, 0.24, 0]}>
            <mesh>
              <boxGeometry args={[1.68, 0.3, 0.09]} />
              <meshLambertMaterial color="#193b36" />
            </mesh>
            <Suspense fallback={null}>
              <Text
                font={FONT_SDF_BOLD_URL}
                fontSize={0.105}
                color="#faf8f1"
                position={[0, 0, 0.055]}
              >
                GitHub · KevinAlejandro17
              </Text>
            </Suspense>
          </group>
          {/* Blade 2: LinkedIn pending */}
          <group position={[-0.08, 1.7, 0.08]} rotation={[0, 0.36, 0]}>
            <mesh>
              <boxGeometry args={[1.45, 0.28, 0.09]} />
              <meshLambertMaterial color="#e7ebdf" />
            </mesh>
            <Suspense fallback={null}>
              <Text
                font={FONT_SDF_URL}
                fontSize={0.1}
                color="#465a4f"
                position={[0, 0, 0.055]}
              >
                LinkedIn · pendiente
              </Text>
            </Suspense>
          </group>
          {/* Blade 3: Correo pending */}
          <group position={[0.06, 1.16, 0.08]} rotation={[0, 0.18, 0]}>
            <mesh>
              <boxGeometry args={[1.45, 0.28, 0.09]} />
              <meshLambertMaterial color="#e7ebdf" />
            </mesh>
            <Suspense fallback={null}>
              <Text
                font={FONT_SDF_URL}
                fontSize={0.1}
                color="#465a4f"
                position={[0, 0, 0.055]}
              >
                Correo · pendiente
              </Text>
            </Suspense>
          </group>
        </InteractiveDestination>
      </group>
    </group>
  );
}
