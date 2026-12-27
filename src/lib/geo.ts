import type { Park } from "./types";

export interface Position {
  lat: number;
  lng: number;
  accuracyM: number;
}

export function haversineM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** Soft check. GPS error gets up to 100 m of slack; a coarse fix never counts. */
export function isOnSite(park: Park, pos: Position | null): boolean {
  if (!pos || pos.accuracyM > 500) return false;
  return haversineM(park, pos) <= park.radiusM + Math.min(pos.accuracyM, 100);
}

export function formatDistance(meters: number): string {
  const miles = meters / 1609.344;
  if (miles < 0.1) return `${Math.round((meters * 3.28084) / 50) * 50} ft away`;
  return `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi away`;
}
