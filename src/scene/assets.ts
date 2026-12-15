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
export const DRACO_DECODER_PATH = "/draco/";
export const ENV_HDR_URLS = {
  daylight: "/assets/env/daylight.hdr",
  evening: "/assets/env/evening.hdr",
} as const;
export const MATCAP_URL = "/assets/textures/copper-matcap.png";
export const BAKED_LIGHTMAP_URL = "/assets/textures/baked-lightmap.png";
export const STONE_COLOR_URL = "/assets/textures/stone-color.png";
export const STONE_NORMAL_URL = "/assets/textures/stone-normal.png";
export const STONE_ROUGHNESS_URL = "/assets/textures/stone-roughness.png";
export const STONE_OCCLUSION_URL = "/assets/textures/stone-occlusion.png";
export const STONE_DISPLACEMENT_URL = "/assets/textures/stone-displacement.png";
export const CLOUD_TEXTURE_URL = "/assets/textures/cloud.png";
export const PROJECT_PREVIEW_URL = "/assets/textures/project-preview.png";
export const PORTAL_EMBLEM_URL = "/assets/icons/portal-emblem.svg";
export const PLAZA_AUDIO_URL = "/assets/media/plaza-chime.wav";
export const PORTFOLIO_VIDEO_URL = "/assets/media/portfolio-demo.webm";
export const FONT_3D_URL = "/fonts/droid-sans-bold.typeface.json";
export const FONT_SDF_URL = "/fonts/ibm-plex-sans-500.woff";
export const FONT_SDF_BOLD_URL = "/fonts/ibm-plex-sans-600.woff";
export const initialAssetStates = (): Record<AssetId, AssetState> => ({
  avatar: "pending",
  gallery: "pending",
  skills: "pending",
  contact: "pending",
});
