import type { RackEntry, Report, StatusId } from "../types";

export const REPORT_COOLDOWN_MS = 15 * 60_000;
export const RACK_TTL_MS = 45 * 60_000;
export const NOTE_MAX = 100;
export const NAME_MAX = 20;
export const GROUP_MAX = 10;
/** Separate people who must report a note or name before it is removed. */
export const FLAGS_TO_HIDE = 2;

export interface Snapshot {
  ready: boolean;
  /** Set when live data can't be loaded; shown to the user. */
  error: string | null;
  /** Latest report for each amenity id. */
  reports: Record<string, Report>;
  rack: RackEntry[];
  /** Amenity id to the time this device may report on it again. */
  cooldowns: Record<string, number>;
  /** Ids of rack entries this device created. */
  myRackIds: string[];
  hasDemo: boolean;
}

/** What GET /api/board returns. */
export interface Board {
  reports: Report[];
  rack: RackEntry[];
  cooldowns: Record<string, number>;
  myRackIds: string[];
}

export interface ReportInput {
  amenityId: string;
  status: StatusId;
  note: string;
  onSite: boolean;
}

export interface RackInput {
  amenityId: string;
  name: string;
  groupSize: number;
  onSite: boolean;
}

export type Result = { ok: true } | { ok: false; message: string };

export interface ParkStore {
  mode: "demo" | "live";
  /** Starts live updates while at least one listener is attached. */
  subscribe(listener: () => void): () => void;
  getSnapshot(): Snapshot;
  submitReport(input: ReportInput): Promise<Result>;
  joinRack(input: RackInput): Promise<Result>;
  leaveRack(id: string): Promise<Result>;
  /** Reports an abusive note or rack name. */
  flag(targetId: string): Promise<Result>;
  /** Demo activity exists only in demo mode, so it can't pollute shared data. */
  demo?: { seed(): void; clear(): void };
}

export const EMPTY_SNAPSHOT: Snapshot = {
  ready: false,
  error: null,
  reports: {},
  rack: [],
  cooldowns: {},
  myRackIds: [],
  hasDemo: false,
};
