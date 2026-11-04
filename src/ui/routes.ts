import { useSyncExternalStore } from "react";
import type { ZoneId } from "../scene/world";

export const ZONE_DESTINATIONS: Record<ZoneId, string> = {
  about: "#sobre-mi",
  projects: "#galeria",
  skills: "#lista/habilidades",
  contact: "#contacto",
};
export type View =
  | "bienvenida"
  | "exploracion"
  | "mapa"
  | "galeria"
  | "detalle"
  | "sobre-mi"
  | "lista"
  | "contacto";
export function parseRoute(hash: string): { view: View; section: string } {
  const [view, section = ""] = hash.replace(/^#/, "").split("/");
  const views: View[] = [
    "bienvenida",
    "exploracion",
    "mapa",
    "galeria",
    "detalle",
    "sobre-mi",
    "lista",
    "contacto",
  ];
  return {
    view: views.includes(view as View) ? (view as View) : "bienvenida",
    section,
  };
}
const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};
export function useRoute() {
  return parseRoute(
    useSyncExternalStore(
      subscribe,
      () => window.location.hash,
      () => "",
    ),
  );
}
export function navigate(hash: string) {
  window.location.hash = hash;
}
