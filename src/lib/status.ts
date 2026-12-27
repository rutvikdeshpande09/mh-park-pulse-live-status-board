import type { Amenity, AmenityType, Report, StatusId } from "./types";

export type Tone = "good" | "warn" | "bad" | "off";

interface StatusDef {
  id: StatusId;
  label: string;
  tone: Tone;
  /** 0 quiet to 2 packed; null when the status says nothing about crowds. */
  crowd: 0 | 1 | 2 | null;
}

export const STATUS_OPTIONS: Record<AmenityType, StatusDef[]> = {
  court: [
    { id: "wide_open", label: "Wide open", tone: "good", crowd: 0 },
    { id: "some_open", label: "1-2 open", tone: "warn", crowd: 1 },
    { id: "full", label: "Full, no wait", tone: "warn", crowd: 2 },
    { id: "full_queue", label: "Full, queue waiting", tone: "bad", crowd: 2 },
    { id: "court_closed", label: "Wet / maintenance", tone: "off", crowd: null },
  ],
  splash: [
    { id: "splash_on", label: "Running", tone: "good", crowd: null },
    { id: "splash_off", label: "Off / scheduled break", tone: "warn", crowd: null },
    { id: "splash_maintenance", label: "Under maintenance", tone: "off", crowd: null },
  ],
  picnic: [
    { id: "picnic_plenty", label: "Plenty available", tone: "good", crowd: 0 },
    { id: "picnic_few", label: "Few left", tone: "warn", crowd: 1 },
    { id: "picnic_taken", label: "All taken / party", tone: "bad", crowd: 2 },
  ],
  field: [
    { id: "field_open", label: "Open play", tone: "good", crowd: 0 },
    { id: "field_reserved", label: "League / reserved", tone: "bad", crowd: 2 },
    { id: "field_closed", label: "Wet / closed", tone: "off", crowd: null },
  ],
};

const BY_ID = new Map(
  Object.values(STATUS_OPTIONS).flatMap((defs) => defs.map((d) => [d.id, d] as const)),
);

export function statusDef(id: StatusId): StatusDef {
  return BY_ID.get(id)!;
}

/** Options worth offering: "1-2 open" means nothing at a park with one court. */
export function optionsFor(amenity: Amenity): StatusDef[] {
  const options = STATUS_OPTIONS[amenity.type];
  if (amenity.type !== "court") return options;
  if (amenity.count === 1) return options.filter((o) => o.id !== "some_open");
  if (amenity.count === 2) {
    return options.map((o) => (o.id === "some_open" ? { ...o, label: "1 open" } : o));
  }
  return options;
}

/** Short text for the status pill on a park card. */
export function pillText(amenity: Amenity, status: StatusId): string {
  const n = amenity.count;
  switch (status) {
    case "wide_open":
      return n && n > 1 ? `${n} of ${n} open` : "Open";
    case "some_open":
      return n === 2 ? "1 of 2 open" : n && n > 2 ? `1-2 of ${n} open` : "Some open";
    case "full":
      return "Full, no wait";
    case "full_queue":
      return "Full, queue";
    case "court_closed":
      return "Wet / maint.";
    case "splash_on":
      return "ON";
    case "splash_off":
      return "OFF";
    case "splash_maintenance":
      return "Maintenance";
    case "picnic_plenty":
      return "Available";
    case "picnic_few":
      return "Few left";
    case "picnic_taken":
      return "All taken";
    case "field_open":
      return "Open play";
    case "field_reserved":
      return "Reserved";
    case "field_closed":
      return "Wet / closed";
  }
}

export type CrowdLevel = "Quiet" | "Moderate" | "Packed";

/**
 * Crowd level from reports that are still current. Returns null when there is
 * nothing recent to go on, so an unreported park never looks "Quiet".
 */
export function crowdLevel(reports: Report[], now: number): CrowdLevel | null {
  const scores = reports
    .filter((r) => freshness(r.createdAt, now) !== "stale")
    .map((r) => statusDef(r.status).crowd)
    .filter((c) => c !== null);
  if (scores.length === 0) return null;
  const avg = scores.reduce((sum: number, c) => sum + c, 0) / scores.length;
  if (avg >= 1.4) return "Packed";
  if (avg >= 0.6) return "Moderate";
  return "Quiet";
}

export type Freshness = "fresh" | "aging" | "stale";
const MINUTE = 60_000;

export function freshness(createdAt: number, now: number): Freshness {
  const age = now - createdAt;
  if (age < 30 * MINUTE) return "fresh";
  if (age <= 90 * MINUTE) return "aging";
  return "stale";
}

export function timeAgo(createdAt: number, now: number): string {
  const mins = Math.max(0, Math.floor((now - createdAt) / MINUTE));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} ${mins === 1 ? "min" : "mins"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hr" : "hrs"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}
