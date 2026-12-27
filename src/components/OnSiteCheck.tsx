import { LocateFixed, MapPinCheck, Smartphone } from "lucide-react";
import { isOnSite } from "@/lib/geo";
import { type LocationState, requestLocation } from "@/lib/hooks";
import type { Park } from "@/lib/types";

/** Shows whether this post will carry the on-site badge, and offers to check. */
export function OnSiteCheck({ park, location }: { park: Park; location: LocationState }) {
  if (isOnSite(park, location.position)) {
    return (
      <p className="flex items-center gap-2 font-bold text-emerald-800">
        <MapPinCheck aria-hidden className="size-5 shrink-0" /> You&apos;re here. This posts as
        verified on-site.
      </p>
    );
  }
  if (location.status === "idle" || location.status === "locating") {
    return (
      <button
        type="button"
        onClick={requestLocation}
        disabled={location.status === "locating"}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-slate-400 px-4 font-bold active:bg-slate-100"
      >
        <LocateFixed aria-hidden className="size-5" />
        {location.status === "locating" ? "Checking your location" : "Verify I'm at the park (optional)"}
      </button>
    );
  }
  return (
    <p className="flex items-center gap-2 text-slate-700">
      <Smartphone aria-hidden className="size-5 shrink-0" />
      {location.status === "ready"
        ? "You're not near this park, so this posts as remote."
        : "Location is off, so this posts as remote."}
    </p>
  );
}
