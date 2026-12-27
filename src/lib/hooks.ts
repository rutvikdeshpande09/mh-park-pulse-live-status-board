import { useEffect, useState, useSyncExternalStore } from "react";
import type { Position } from "./geo";
import { fetchWeather, type Weather } from "./weather";

// Current time, ticking so "6 mins ago" and its color stay honest.
let now = 0;
const nowListeners = new Set<() => void>();
let nowTimer: ReturnType<typeof setInterval> | undefined;

function tick() {
  now = Date.now();
  nowListeners.forEach((l) => l());
}

function subscribeNow(listener: () => void) {
  nowListeners.add(listener);
  if (nowListeners.size === 1) {
    nowTimer = setInterval(tick, 10_000);
    document.addEventListener("visibilitychange", tick);
    tick();
  }
  return () => {
    nowListeners.delete(listener);
    if (nowListeners.size === 0) {
      clearInterval(nowTimer);
      document.removeEventListener("visibilitychange", tick);
    }
  };
}

/** Milliseconds since epoch; 0 until the page has hydrated. */
export function useNow(): number {
  return useSyncExternalStore(subscribeNow, () => now, () => 0);
}

export interface LocationState {
  status: "idle" | "locating" | "ready" | "denied" | "unavailable";
  position: Position | null;
}

const IDLE: LocationState = { status: "idle", position: null };
let location: LocationState = IDLE;
let watchId: number | null = null;
const locationListeners = new Set<() => void>();

function setLocation(next: LocationState) {
  location = next;
  locationListeners.forEach((l) => l());
}

export function requestLocation() {
  if (!("geolocation" in navigator)) {
    setLocation({ status: "unavailable", position: null });
    return;
  }
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  setLocation({ status: "locating", position: location.position });
  watchId = navigator.geolocation.watchPosition(
    ({ coords }) =>
      setLocation({
        status: "ready",
        position: { lat: coords.latitude, lng: coords.longitude, accuracyM: coords.accuracy },
      }),
    (err) =>
      setLocation({
        status: err.code === err.PERMISSION_DENIED ? "denied" : "unavailable",
        position: null,
      }),
    { enableHighAccuracy: true, maximumAge: 30_000, timeout: 20_000 },
  );
}

function subscribeLocation(listener: () => void) {
  locationListeners.add(listener);
  // Only start without a tap if permission was already granted.
  if (location.status === "idle" && navigator.permissions) {
    navigator.permissions
      .query({ name: "geolocation" })
      .then((p) => {
        if (p.state === "granted" && location.status === "idle") requestLocation();
      })
      .catch(() => {});
  }
  return () => {
    locationListeners.delete(listener);
    if (locationListeners.size === 0 && watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
      location = IDLE;
    }
  };
}

export function useLocation(): LocationState {
  return useSyncExternalStore(subscribeLocation, () => location, () => IDLE);
}

export type WeatherState = { status: "loading" | "error" } | ({ status: "ready" } & Weather);

export function useWeather(allowPreview: boolean): WeatherState {
  const [state, setState] = useState<WeatherState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        // Demo mode only: /?previewTemp=96 shows the heat banner on a cool day.
        const preview = Number(new URLSearchParams(window.location.search).get("previewTemp"));
        if (allowPreview && preview) {
          if (!cancelled) setState({ status: "ready", tempF: preview, uv: 9 });
          return;
        }
        // The server route is cached, but Open-Meteo's free quota is per IP and
        // hosts share IPs. If it fails, ask Open-Meteo from this device instead.
        const res = await fetch("/api/weather").catch(() => null);
        const data = res?.ok ? ((await res.json()) as Weather) : await fetchWeather();
        if (!cancelled) setState({ status: "ready", ...data });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    }
    void load();
    const timer = setInterval(load, 10 * 60_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [allowPreview]);

  return state;
}
