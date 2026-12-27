"use client";

import { Check, LocateFixed, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { haversineM } from "@/lib/geo";
import { requestLocation, useLocation, useNow, useWeather } from "@/lib/hooks";
import { PARKS } from "@/lib/parks";
import { getStore, useParkData } from "@/lib/store";
import type { ParkStore } from "@/lib/store/types";
import type { Amenity, Filter, Park } from "@/lib/types";
import { HIGH_HEAT_F } from "@/lib/weather";
import { CheckInSheet } from "./CheckInSheet";
import { FilterBar } from "./FilterBar";
import { HeatBanner } from "./HeatBanner";
import { ParkCard } from "./ParkCard";
import { RackSheet } from "./RackSheet";
import { SignHeader } from "./SignHeader";

interface OpenSheet {
  kind: "checkin" | "rack";
  park: Park;
  amenity: Amenity;
}

export function ParkBoard({ mode }: { mode: ParkStore["mode"] }) {
  const store = getStore(mode);
  const data = useParkData(store);
  const now = useNow();
  const location = useLocation();
  const weather = useWeather(mode === "demo");
  const [filter, setFilter] = useState<Filter>("all");
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const parks = PARKS.map((park) => ({
    park,
    amenities: park.amenities.filter((a) => filter === "all" || a.category === filter),
    distanceM: location.position ? haversineM(park, location.position) : null,
  }))
    .filter((p) => p.amenities.length > 0)
    .sort((a, b) => (a.distanceM ?? 0) - (b.distanceM ?? 0));

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-slate-100 sm:border-x-2 sm:border-slate-400">
      <SignHeader weather={weather} />
      {weather.status === "ready" && weather.tempF > HIGH_HEAT_F && (
        <HeatBanner tempF={weather.tempF} onShowSplash={() => setFilter("splash")} />
      )}
      <FilterBar value={filter} onChange={setFilter} />

      <main className="px-3 py-3">
        {data.error && (
          <p role="alert" className="mb-3 flex items-center gap-2 rounded-lg bg-rose-700 p-3 font-bold text-white">
            <WifiOff aria-hidden className="size-5 shrink-0" /> {data.error}
          </p>
        )}

        {PARKS.length > 1 && location.status !== "ready" && (
          <div className="mb-3">
            <button
              type="button"
              onClick={requestLocation}
              disabled={location.status === "locating"}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-slate-400 bg-white px-4 font-bold active:bg-slate-100"
            >
              <LocateFixed aria-hidden className="size-5" />
              {location.status === "locating" ? "Finding you" : "Sort by distance from me"}
            </button>
            {location.status === "denied" && (
              <p role="status" className="mt-2 text-slate-700">
                Location is blocked. Allow it for this site in your browser settings to see distances.
              </p>
            )}
            {location.status === "unavailable" && (
              <p role="status" className="mt-2 text-slate-700">
                Couldn&apos;t get your location. Try again with a clearer view of the sky.
              </p>
            )}
          </div>
        )}

        {data.ready && now > 0 ? (
          <ul className="grid gap-3">
            {parks.map(({ park, amenities, distanceM }) => (
              <ParkCard
                key={park.id}
                park={park}
                amenities={amenities}
                data={data}
                now={now}
                distanceM={distanceM}
                onUpdate={(amenity) => setSheet({ kind: "checkin", park, amenity })}
                onRack={(amenity) => setSheet({ kind: "rack", park, amenity })}
              />
            ))}
          </ul>
        ) : (
          <p role="status" className="py-16 text-center text-lg font-bold text-slate-700">
            Loading park status
          </p>
        )}
      </main>

      <footer className="px-4 pt-2 pb-8 text-sm text-slate-700">
        {PARKS.length === 1 && <p className="mb-2">Now covering {PARKS[0].name}.</p>}
        <p>
          Reports come from neighbors, not the City of Mountain House. Conditions can change before
          you arrive.
        </p>
        <p className="mt-2">
          Weather by{" "}
          <a className="underline" href="https://open-meteo.com/">
            Open-Meteo
          </a>
        </p>
        {store.demo && (
          <div className="mt-4 border-t-2 border-slate-300 pt-3">
            <p>
              Demo mode: updates stay on this device.
              {data.hasDemo && " Sample activity is on, with a new update every 20 seconds."}
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  store.demo?.seed();
                  setToast("Demo activity added");
                }}
                className="min-h-11 rounded-lg border-2 border-slate-400 px-3 font-bold"
              >
                Seed demo activity
              </button>
              {data.hasDemo && (
                <button
                  type="button"
                  onClick={() => {
                    store.demo?.clear();
                    setToast("Demo activity cleared");
                  }}
                  className="min-h-11 px-3 font-bold underline"
                >
                  Clear demo
                </button>
              )}
            </div>
          </div>
        )}
      </footer>

      {sheet?.kind === "checkin" && (
        <CheckInSheet
          store={store}
          park={sheet.park}
          initialAmenity={sheet.amenity}
          data={data}
          now={now}
          location={location}
          onClose={() => setSheet(null)}
          onPosted={(message) => {
            setSheet(null);
            setToast(message);
          }}
        />
      )}
      {sheet?.kind === "rack" && (
        <RackSheet
          store={store}
          park={sheet.park}
          amenity={sheet.amenity}
          data={data}
          now={now}
          location={location}
          onClose={() => setSheet(null)}
        />
      )}

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center">
        {toast && (
          <p className="flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 font-bold text-white">
            <Check aria-hidden className="size-5" /> {toast}
          </p>
        )}
      </div>
    </div>
  );
}
