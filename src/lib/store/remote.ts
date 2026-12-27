import {
  type Board,
  EMPTY_SNAPSHOT,
  type ParkStore,
  type Result,
  type Snapshot,
} from "./types";

const POLL_MS = 5000;
const LOAD_ERROR = "Can't load live updates. Check your connection.";
const SAVE_ERROR = "That didn't save. Check your connection and try again.";

/** Shared board backed by /api. Checks for changes every 5 s while on screen. */
export function createRemoteStore(): ParkStore {
  let snapshot: Snapshot = EMPTY_SNAPSHOT;
  let timer: ReturnType<typeof setInterval> | undefined;
  let latestLoad = 0;
  let loading = 0;
  const listeners = new Set<() => void>();

  function publish(next: Snapshot) {
    snapshot = next;
    listeners.forEach((l) => l());
  }

  async function load() {
    const thisLoad = ++latestLoad;
    loading++;
    try {
      const res = await fetch("/api/board", { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(`Board ${res.status}`);
      const board = (await res.json()) as Board;
      if (thisLoad !== latestLoad) return; // A newer load will report instead.
      publish({
        ready: true,
        error: null,
        hasDemo: false,
        reports: Object.fromEntries(board.reports.map((r) => [r.amenityId, r])),
        rack: board.rack,
        cooldowns: board.cooldowns,
        myRackIds: board.myRackIds,
      });
    } catch {
      // Keep showing the last known board; its timestamps still tell the truth.
      if (thisLoad === latestLoad) publish({ ...snapshot, ready: true, error: LOAD_ERROR });
    } finally {
      loading--;
    }
  }

  function loadIfVisible() {
    // A slow request must get to finish, or an outage would never be reported.
    if (loading === 0 && document.visibilityState === "visible") void load();
  }

  async function send(method: "POST" | "DELETE", path: string, body?: unknown): Promise<Result> {
    try {
      const res = await fetch(path, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        return { ok: false, message: data?.error ?? SAVE_ERROR };
      }
    } catch {
      return { ok: false, message: SAVE_ERROR };
    }
    await load();
    return { ok: true };
  }

  return {
    mode: "live",
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        void load();
        timer = setInterval(loadIfVisible, POLL_MS);
        document.addEventListener("visibilitychange", loadIfVisible);
        window.addEventListener("online", loadIfVisible);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          clearInterval(timer);
          document.removeEventListener("visibilitychange", loadIfVisible);
          window.removeEventListener("online", loadIfVisible);
        }
      };
    },
    getSnapshot: () => snapshot,
    submitReport: (input) => send("POST", "/api/reports", input),
    joinRack: (input) => send("POST", "/api/rack", input),
    leaveRack: (id) => send("DELETE", `/api/rack/${encodeURIComponent(id)}`),
    flag: (targetId) => send("POST", "/api/flags", { targetId }),
  };
}
