import { Suspense, useRef, useState } from "react";
import { Float, Image, Svg, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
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
  PROJECT_PREVIEW_URL,
} from "./assets";
import InteractiveDestination from "./InteractiveDestination";
import { prefersReducedMotion } from "./world";

const ABOUT_COLUMNS = [
  {
    id: "perfil",
    title: "Perfil",
    position: [-2.35, 0.08, -0.25] as [number, number, number],
    detail: PROFILE.introduction,
  },
  {
    id: "enfoque",
    title: "Enfoque",
    position: [2.35, 0.08, -0.25] as [number, number, number],
    detail: PROFILE.approach,
  },
  {
    id: "arquitectura",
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
  const [selected, setSelected] = useState<string | null>(null);
  const toggle = (id: string) =>
    setSelected((current) => (current === id ? null : id));

  return (
    <group name="pavilion-about">
      {/* Stepped circular podium for the main 3.0m avatar */}
      <group position={[0, 0.08, -0.65]}>
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.25, 1.38, 0.18, 36]} />
          <meshStandardMaterial color="#e7ebdf" roughness={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.185, 0]}>
          <ringGeometry args={[1.05, 1.22, 36]} />
          <meshStandardMaterial color="#6a9e8d" roughness={0.6} />
        </mesh>
        <group position={[0, 0.18, 0]} scale={1.35}>
          {children}
        </group>
      </group>

      {/* Interactive lectern */}
      <group position={[-1.65, 0.08, 1.65]}>
        <InteractiveDestination
          active={selected === "atril"}
          onActivate={() => toggle("atril")}
          onClose={() => setSelected(null)}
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
            <meshStandardMaterial color="#d9cfba" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <boxGeometry args={[0.22, 1.32, 0.22]} />
            <meshStandardMaterial color="#193b36" roughness={0.6} />
          </mesh>
          <group position={[0, 1.5, 0.06]} rotation={[-0.36, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.25, 0.78, 0.1]} />
              <meshStandardMaterial color="#193b36" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, 0.06]}>
              <boxGeometry args={[1.1, 0.64, 0.03]} />
              <meshStandardMaterial color="#fdfcf7" roughness={0.9} />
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
        const isSelected = selected === col.id;
        return (
          <group key={col.id} position={col.position}>
            <InteractiveDestination
              active={isSelected}
              onActivate={() => toggle(col.id)}
              onClose={() => setSelected(null)}
              label={col.title}
              subtitle="01 · SOBRE MÍ"
              detailText={col.detail}
              ctaLabel="Ver perfil completo"
              ctaHref="#sobre-mi"
              color="#6a9e8d"
              ringRadius={0.78}
              htmlPosition={[0, 2.55, 0]}
            >
              <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.92, 0.2, 0.92]} />
                <meshStandardMaterial color="#d9cfba" roughness={0.85} />
              </mesh>
              <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.66, 1.7, 0.42]} />
                <meshStandardMaterial
                  color={isSelected || activeZone ? "#2d5548" : "#193b36"}
                  roughness={0.62}
                />
              </mesh>
              <mesh position={[0, 1.98, 0]} castShadow>
                <boxGeometry args={[0.74, 0.16, 0.5]} />
                <meshStandardMaterial
                  color="#6a9e8d"
                  emissive="#6a9e8d"
                  emissiveIntensity={isSelected ? 0.55 : 0.18}
                  roughness={0.45}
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

const PROJECT = PROJECTS[0];
const PROJECT_PEDESTALS = [
  {
    id: "contexto",
    title: "Contexto",
    position: [-2.25, 0.08, 1.95] as [number, number, number],
    detail: PROJECT.context || "Contexto pendiente.",
    ctaLabel: "Abrir detalle",
    ctaHref: projectHref(PROJECT.id),
    external: false,
  },
  {
    id: "stack",
    title: "Stack",
    position: [0, 0.08, 2.2] as [number, number, number],
    detail: (PROJECT.technologies || []).join(" · "),
    ctaLabel: "Ver galería",
    ctaHref: "#galeria",
    external: false,
  },
  {
    id: "repositorio",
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
  const [selected, setSelected] = useState<string | null>(null);
  const toggle = (id: string) =>
    setSelected((current) => (current === id ? null : id));
  const title = projectTitle(PROJECT);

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

      {/* Large 2.4m x 1.5m editorial screen with local <Image> — primary click opens #detalle/portafolio */}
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
              <meshStandardMaterial color="#d9ba71" roughness={0.45} metalness={0.35} />
            </mesh>
          ))}
          <mesh position={[0, 1.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.56, 1.66, 0.12]} />
            <meshStandardMaterial color="#193b36" roughness={0.55} />
          </mesh>
          <mesh position={[0, 1.44, 0.068]}>
            <planeGeometry args={[2.4, 1.5]} />
            <meshStandardMaterial color="#f3f0e8" roughness={0.9} />
          </mesh>
          <Suspense fallback={null}>
            <Image
              url={PROJECT_PREVIEW_URL}
              scale={[2.36, 1.46]}
              position={[0, 1.44, 0.075]}
              toneMapped={false}
            />
          </Suspense>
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
            <meshStandardMaterial color="#193b36" roughness={0.55} />
          </mesh>
          <mesh position={[0, 1.45, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.66, 0.66, 0.1, 32]} />
            <meshStandardMaterial color="#faf8f1" roughness={0.8} />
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
        const isSelected = selected === ped.id;
        return (
          <group key={ped.id} position={ped.position}>
            <InteractiveDestination
              active={isSelected}
              onActivate={() => toggle(ped.id)}
              onClose={() => setSelected(null)}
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
              <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.48, 0.56, 0.2, 16]} />
                <meshStandardMaterial color="#d9cfba" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.62, 1.05, 0.52]} />
                <meshStandardMaterial color="#193b36" roughness={0.62} />
              </mesh>
              <mesh position={[0, 1.3, 0]} rotation={[-0.25, 0, 0]} castShadow>
                <boxGeometry args={[0.78, 0.34, 0.56]} />
                <meshStandardMaterial
                  color="#738fba"
                  emissive="#738fba"
                  emissiveIntensity={isSelected ? 0.5 : 0.18}
                  roughness={0.45}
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
    id: "web",
    skill: SKILLS[0],
    position: [-2.3, 0.08, 1.25] as [number, number, number],
  },
  {
    id: "3d",
    skill: SKILLS[1],
    position: [0, 0.08, 2.0] as [number, number, number],
  },
  {
    id: "design",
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
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.56, 0.66, 0.2, 20]} />
          <meshStandardMaterial color="#d9cfba" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.44, 0.96, 16]} />
          <meshStandardMaterial color="#193b36" roughness={0.58} />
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
                  roughness={0.38}
                  metalness={0.4}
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
  const [selected, setSelected] = useState<string | null>(null);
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
          selected={selected === item.id}
          onSelect={() =>
            setSelected((current) => (current === item.id ? null : item.id))
          }
          onClose={() => setSelected(null)}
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
  const [selected, setSelected] = useState<"mailbox" | "totem" | null>(null);
  const envelopeFlap = useRef<Group>(null);
  const reducedMotion = prefersReducedMotion();

  useFrame(({ clock }) => {
    if (!envelopeFlap.current) return;
    const open = selected === "mailbox";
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
          active={selected === "mailbox"}
          onActivate={() =>
            setSelected((c) => (c === "mailbox" ? null : "mailbox"))
          }
          onClose={() => setSelected(null)}
          label="Buzón de contacto"
          subtitle="04 · ESCRIBIR A KEVIN"
          detailText="Consulta los canales verificados o prueba el formulario accesible en la vista de Contacto."
          ctaLabel="Ir a Contacto"
          ctaHref="#contacto"
          color="#d9ba71"
          ringRadius={0.92}
          htmlPosition={[0, 2.55, 0]}
        >
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.45, 0.54, 0.2, 16]} />
            <meshStandardMaterial color="#d9cfba" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow>
            <boxGeometry args={[0.24, 1.0, 0.24]} />
            <meshStandardMaterial color="#193b36" roughness={0.58} />
          </mesh>
          <mesh position={[0, 1.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.38, 0.88, 0.56]} />
            <meshStandardMaterial color="#d9ba71" roughness={0.42} metalness={0.28} />
          </mesh>
          <mesh position={[0, 1.38, 0.3]}>
            <boxGeometry args={[1.12, 0.66, 0.05]} />
            <meshStandardMaterial color="#faf8f1" roughness={0.85} />
          </mesh>
          <group ref={envelopeFlap} position={[0, 1.52, 0.33]}>
            <mesh position={[0, 0.12, 0]} castShadow>
              <boxGeometry args={[1.08, 0.36, 0.04]} />
              <meshStandardMaterial color="#efe7d2" roughness={0.82} />
            </mesh>
            <mesh position={[0, -0.04, 0.03]}>
              <cylinderGeometry args={[0.11, 0.11, 0.04, 16]} />
              <meshStandardMaterial color="#b55e3d" roughness={0.5} />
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
          active={selected === "totem"}
          onActivate={() =>
            setSelected((c) => (c === "totem" ? null : "totem"))
          }
          onClose={() => setSelected(null)}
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
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.52, 0.2, 16]} />
            <meshStandardMaterial color="#d9cfba" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.38, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.13, 2.45, 12]} />
            <meshStandardMaterial color="#193b36" roughness={0.55} />
          </mesh>
          <mesh position={[0, 2.68, 0]} castShadow>
            <octahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#d9ba71" roughness={0.4} metalness={0.35} />
          </mesh>
          {/* Blade 1: GitHub */}
          <group position={[0.1, 2.24, 0.08]} rotation={[0, 0.24, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.68, 0.3, 0.09]} />
              <meshStandardMaterial color="#193b36" roughness={0.55} />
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
            <mesh castShadow>
              <boxGeometry args={[1.45, 0.28, 0.09]} />
              <meshStandardMaterial color="#e7ebdf" roughness={0.78} />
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
            <mesh castShadow>
              <boxGeometry args={[1.45, 0.28, 0.09]} />
              <meshStandardMaterial color="#e7ebdf" roughness={0.78} />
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
