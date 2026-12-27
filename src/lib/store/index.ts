import { useSyncExternalStore } from "react";
import { createLocalStore } from "./local";
import { createRemoteStore } from "./remote";
import { EMPTY_SNAPSHOT, type ParkStore, type Snapshot } from "./types";

const stores: Partial<Record<ParkStore["mode"], ParkStore>> = {};

/** One store per mode for the life of the page. */
export function getStore(mode: ParkStore["mode"]): ParkStore {
  return (stores[mode] ??= mode === "live" ? createRemoteStore() : createLocalStore());
}

export function useParkData(store: ParkStore): Snapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, () => EMPTY_SNAPSHOT);
}
