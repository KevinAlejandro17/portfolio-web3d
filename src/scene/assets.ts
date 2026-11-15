import type { ZoneId } from "./world";
export const ASSETS = [
  {
    id: "avatar",
    zone: "about",
    url: "/assets/models/avatar.glb",
    label: "Representación de Kevin",
  },
  {
    id: "gallery",
    zone: "projects",
    url: "/assets/models/gallery.glb",
    label: "Galería de proyectos",
  },
  {
    id: "skills",
    zone: "skills",
    url: "/assets/models/skills.glb",
    label: "Escultura de habilidades",
  },
  {
    id: "contact",
    zone: "contact",
    url: "/assets/models/contact.glb",
    label: "Buzón de contacto",
  },
] as const satisfies readonly {
  id: string;
  zone: ZoneId;
  url: string;
  label: string;
}[];
export type AssetId = (typeof ASSETS)[number]["id"];
export type AssetState = "pending" | "ready" | "failed";
export const MATCAP_URL = "/assets/textures/copper-matcap.png";
export const initialAssetStates = (): Record<AssetId, AssetState> => ({
  avatar: "pending",
  gallery: "pending",
  skills: "pending",
  contact: "pending",
});
