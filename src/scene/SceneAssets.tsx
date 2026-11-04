import { Component, Suspense, useEffect, useMemo, type ReactNode } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import { Mesh, MeshMatcapMaterial, SRGBColorSpace } from "three";
import { ASSETS, MATCAP_URL, type AssetId, type AssetState } from "./assets";
import { ZONES } from "./world";
import InteractiveDestination from "./InteractiveDestination";
import { ZONE_DESTINATIONS } from "../ui/routes";
import { PROJECTS, projectHref } from "../content/portfolio";
type Report = (id: AssetId, state: AssetState) => void;
// These exports need no Draco decoder. Meshopt decoding is bundled, not fetched from a CDN.
export function preloadModels() {
  ASSETS.forEach((asset) => useGLTF.preload(asset.url, false, true));
}
export function clearFailedModels(ids: AssetId[]) {
  ASSETS.filter((asset) => ids.includes(asset.id)).forEach((asset) =>
    useGLTF.clear(asset.url),
  );
  if (ids.includes("skills")) useTexture.clear(MATCAP_URL);
}
function Model({
  asset,
  report,
}: {
  asset: (typeof ASSETS)[number];
  report: Report;
}) {
  const { scene } = useGLTF(asset.url, false, true);
  const instance = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);
  useEffect(() => report(asset.id, "ready"), [asset.id, report]);
  return <primitive object={instance} dispose={null} />;
}
function MatcapModel({
  asset,
  report,
}: {
  asset: (typeof ASSETS)[number];
  report: Report;
}) {
  const { scene } = useGLTF(asset.url, false, true);
  const matcap = useTexture(MATCAP_URL);
  const material = useMemo(() => {
    matcap.colorSpace = SRGBColorSpace;
    const result = new MeshMatcapMaterial({ matcap });
    result.name = "Copper_Matcap";
    return result;
  }, [matcap]);
  const instance = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const materials = Array.isArray(obj.material)
          ? obj.material
          : [obj.material];
        const replacements = materials.map((mat) =>
          mat.name === "Accent_Matcap" ? material : mat,
        );
        obj.material = Array.isArray(obj.material)
          ? replacements
          : replacements[0];
      }
    });
    return copy;
  }, [scene, material]);
  useEffect(() => {
    report(asset.id, "ready");
    return () => material.dispose();
  }, [asset.id, report, material]);
  return <primitive object={instance} dispose={null} />;
}
function Placeholder({ failed = false }: { failed?: boolean }) {
  return (
    <mesh position={[0, 0.6, 0]}>
      <boxGeometry args={[1.1, 1.1, 1.1]} />
      <meshStandardMaterial color={failed ? "#aa7258" : "#a4b6a3"} wireframe />
    </mesh>
  );
}
class AssetBoundary extends Component<
  { id: AssetId; report: Report; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.report(this.props.id, "failed");
  }
  render() {
    return this.state.failed ? <Placeholder failed /> : this.props.children;
  }
}
// Reuse the original GLB and loader cache for the moving visitor. Failure stays local.
export function VisitorModel() {
  return (
    <group scale={0.4} position={[0, -0.58, 0]} rotation={[0, Math.PI, 0]}>
      <AssetBoundary id="avatar" report={() => {}}>
        <Model asset={ASSETS[0]} report={() => {}} />
      </AssetBoundary>
    </group>
  );
}
// Isolate failures by asset; cached glTF geometry and textures remain loader-owned.
export default function SceneAssets({ report }: { report: Report }) {
  return (
    <group name="portfolio-assets">
      {ASSETS.map((asset) => {
        const zone = ZONES.find((item) => item.id === asset.zone)!;
        return (
          <group
            key={asset.id}
            name={`zone-${zone.id}`}
            position={zone.position}
          >
            <mesh position={[0, -0.02, 0]} receiveShadow>
              <boxGeometry args={[3.6, 0.16, 3.4]} />
              <meshStandardMaterial color="#f6f0df" roughness={0.95} />
            </mesh>
            <InteractiveDestination
              href={
                asset.id === "gallery" && PROJECTS[0]
                  ? projectHref(PROJECTS[0].id)
                  : ZONE_DESTINATIONS[asset.zone]
              }
            >
              <AssetBoundary id={asset.id} report={report}>
                <Suspense fallback={<Placeholder />}>
                  {asset.id === "skills" ? (
                    <MatcapModel asset={asset} report={report} />
                  ) : (
                    <Model asset={asset} report={report} />
                  )}
                </Suspense>
              </AssetBoundary>
            </InteractiveDestination>
          </group>
        );
      })}
    </group>
  );
}
