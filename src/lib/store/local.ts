import type { RackEntry, Report } from "../types";
import { demoRack, demoReports, randomReport } from "./demo";
import {
  COOLDOWNS_KEY,
  cooldownMessage,
  MY_RACK_KEY,
  newId,
  readJson,
  setCooldown,
  writeJson,
} from "./storage";
import {
  EMPTY_SNAPSHOT,
  type ParkStore,
  RACK_TTL_MS,
  REPORT_COOLDOWN_MS,
  type Snapshot,
} from "./types";

const REPORTS_KEY = "mhpp:reports";
const RACK_KEY = "mhpp:rack";
const SIMULATED_UPDATE_MS = 20_000;

/** Stores everything on this device. Tabs sync through the `storage` event. */
export function createLocalStore(): ParkStore {
  let snapshot: Snapshot = EMPTY_SNAPSHOT;
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setInterval> | undefined;

  const getReports = () => readJson<Record<string, Report>>(REPORTS_KEY, {});
  const getRack = () =>
    readJson<RackEntry[]>(RACK_KEY, []).filter((e) => e.expiresAt > Date.now());

  function refresh() {
    const reports = getReports();
    const rack = getRack();
    snapshot = {
      ready: true,
      error: null,
      reports,
      rack,
      cooldowns: readJson(COOLDOWNS_KEY, {}),
      myRackIds: readJson(MY_RACK_KEY, []),
      hasDemo: Object.values(reports).some((r) => r.demo) || rack.some((e) => e.demo),
    };
    listeners.forEach((l) => l());
  }

  /** Adds demo reports without overwriting anything a person posted. */
  function addDemo(incoming: Report[]) {
    const reports = getReports();
    for (const r of incoming) {
      const existing = reports[r.amenityId];
      if (!existing || existing.demo) reports[r.amenityId] = r;
    }
    writeJson(REPORTS_KEY, reports);
  }

  function simulate() {
    if (!snapshot.hasDemo || document.visibilityState !== "visible") return;
    addDemo([randomReport(Date.now())]);
    refresh();
  }

  function onStorage(e: StorageEvent) {
    if (e.key === null || e.key.startsWith("mhpp:")) refresh();
  }

  return {
    mode: "demo",
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        window.addEventListener("storage", onStorage);
        timer = setInterval(simulate, SIMULATED_UPDATE_MS);
        refresh();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          window.removeEventListener("storage", onStorage);
          clearInterval(timer);
        }
      };
    },
    getSnapshot: () => snapshot,

    async submitReport({ amenityId, status, note, onSite }) {
      const now = Date.now();
      const until = readJson<Record<string, number>>(COOLDOWNS_KEY, {})[amenityId] ?? 0;
      if (until > now) return { ok: false, message: cooldownMessage(until) };
      writeJson(REPORTS_KEY, {
        ...getReports(),
        [amenityId]: {
          id: newId(),
          amenityId,
          status,
          note: note.trim() || null,
          onSite,
          createdAt: now,
        } satisfies Report,
      });
      setCooldown(amenityId, now + REPORT_COOLDOWN_MS);
      refresh();
      return { ok: true };
    },

    async joinRack({ amenityId, name, groupSize, onSite }) {
      const now = Date.now();
      const rack = getRack();
      const mine = readJson<string[]>(MY_RACK_KEY, []);
      if (rack.some((e) => e.amenityId === amenityId && mine.includes(e.id))) {
        return { ok: false, message: "You're already on this rack." };
      }
      const entry: RackEntry = {
        id: newId(),
        amenityId,
        name: name.trim(),
        groupSize,
        onSite,
        createdAt: now,
        expiresAt: now + RACK_TTL_MS,
      };
      writeJson(RACK_KEY, [...rack, entry]);
      writeJson(MY_RACK_KEY, [...mine, entry.id]);
      refresh();
      return { ok: true };
    },

    async leaveRack(id) {
      writeJson(RACK_KEY, getRack().filter((e) => e.id !== id));
      writeJson(MY_RACK_KEY, readJson<string[]>(MY_RACK_KEY, []).filter((x) => x !== id));
      refresh();
      return { ok: true };
    },

    async flag(targetId) {
      const reports = Object.entries(getReports()).map(([id, r]) => [
        id,
        r.id === targetId ? { ...r, note: null } : r,
      ]);
      writeJson(REPORTS_KEY, Object.fromEntries(reports));
      writeJson(RACK_KEY, getRack().filter((e) => e.id !== targetId));
      refresh();
      return { ok: true };
    },

    demo: {
      seed() {
        const now = Date.now();
        addDemo(demoReports(now));
        writeJson(RACK_KEY, [...getRack().filter((e) => !e.demo), ...demoRack(now)]);
        refresh();
      },
      clear() {
        const kept = Object.entries(getReports()).filter(([, r]) => !r.demo);
        writeJson(REPORTS_KEY, Object.fromEntries(kept));
        writeJson(RACK_KEY, getRack().filter((e) => !e.demo));
        refresh();
      },
    },
  };
}
