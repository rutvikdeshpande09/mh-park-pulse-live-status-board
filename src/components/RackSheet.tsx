"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { isOnSite } from "@/lib/geo";
import type { LocationState } from "@/lib/hooks";
import { GROUP_MAX, NAME_MAX, type ParkStore, type Result, type Snapshot } from "@/lib/store/types";
import { timeAgo } from "@/lib/status";
import type { Amenity, Park } from "@/lib/types";
import { FlagButton } from "./FlagButton";
import { OnSiteCheck } from "./OnSiteCheck";
import { Sheet } from "./Sheet";
import { SiteBadge } from "./SiteBadge";
import { PRIMARY_BUTTON } from "./ui";

interface Props {
  store: ParkStore;
  park: Park;
  amenity: Amenity;
  data: Snapshot;
  now: number;
  location: LocationState;
  onClose: () => void;
}

export function RackSheet({ store, park, amenity, data, now, location, onClose }: Props) {
  const [name, setName] = useState("");
  const [groupSize, setGroupSize] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const entries = data.rack
    .filter((e) => e.amenityId === amenity.id && e.expiresAt > now)
    .sort((a, b) => a.createdAt - b.createdAt);
  const players = entries.reduce((sum, e) => sum + e.groupSize, 0);
  const needed = amenity.category === "basketball" ? 6 : 4;
  const joined = entries.some((e) => data.myRackIds.includes(e.id));

  async function run(action: Promise<Result>) {
    setBusy(true);
    setError(null);
    try {
      const result = await action;
      if (!result.ok) setError(result.message);
    } catch {
      setError("That didn't save. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title="Digital paddle rack" subtitle={`${amenity.name}, ${park.name}`} onClose={onClose}>
      {entries.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg leading-snug">
          Nobody is waiting. Add your group so neighbors can see a game forming.
        </p>
      ) : (
        <>
          <p className="mb-2 text-lg font-bold">
            {players >= needed
              ? `${players} players waiting, enough for ${amenity.category === "basketball" ? "3 on 3" : "doubles"}`
              : `${players} waiting, ${needed - players} more for ${amenity.category === "basketball" ? "3 on 3" : "doubles"}`}
          </p>
          <ol className="overflow-hidden rounded-lg border-2 border-slate-300">
            {entries.map((e, i) => {
              const mine = data.myRackIds.includes(e.id);
              return (
                <li
                  key={e.id}
                  className={`flex items-center gap-3 px-3 py-3 not-last:border-b-2 not-last:border-slate-200 ${mine ? "bg-sky-100" : ""}`}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-950 pt-0.5 font-bold text-white">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg leading-tight font-bold wrap-anywhere">
                      {e.name}
                      {mine && " (you)"}, group of {e.groupSize}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 text-sm text-slate-700">
                      <span>
                        {i === 0 ? "Next up, joined " : "Joined "}
                        {timeAgo(e.createdAt, now)}
                      </span>
                      {e.onSite && <SiteBadge onSite />}
                    </p>
                  </div>
                  {!mine && <FlagButton store={store} targetId={e.id} what="name" />}
                  {mine && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => run(store.leaveRack(e.id))}
                      className="min-h-12 shrink-0 rounded-lg border-2 border-slate-950 bg-white px-4 font-bold"
                    >
                      Leave
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}

      {!joined && (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || busy) return;
            void run(
              store.joinRack({
                amenityId: amenity.id,
                name,
                groupSize,
                onSite: isOnSite(park, location.position),
              }),
            );
          }}
        >
          <label className="block font-bold">
            First name or initials
            <input
              type="text"
              value={name}
              maxLength={NAME_MAX}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 min-h-13 w-full rounded-lg border-2 border-slate-400 px-3 text-lg font-medium"
            />
          </label>
          <div className="mt-4 flex items-center justify-between" role="group" aria-label="Group size">
            <span className="font-bold">Group size</span>
            <span className="flex items-center gap-3">
              <button
                type="button"
                aria-label="One fewer player"
                disabled={groupSize <= 1}
                onClick={() => setGroupSize((n) => n - 1)}
                className="grid size-13 place-items-center rounded-lg border-2 border-slate-400 disabled:text-slate-400"
              >
                <Minus aria-hidden />
              </button>
              <output className="w-8 text-center text-2xl font-extrabold tabular-nums">{groupSize}</output>
              <button
                type="button"
                aria-label="One more player"
                disabled={groupSize >= GROUP_MAX}
                onClick={() => setGroupSize((n) => n + 1)}
                className="grid size-13 place-items-center rounded-lg border-2 border-slate-400 disabled:text-slate-400"
              >
                <Plus aria-hidden />
              </button>
            </span>
          </div>
          <div className="mt-4">
            <OnSiteCheck park={park} location={location} />
          </div>
          <button type="submit" disabled={!name.trim() || busy} className={`${PRIMARY_BUTTON} mt-4`}>
            Join paddle rack
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 font-bold text-rose-700">
          {error}
        </p>
      )}
      <p className="mt-3 text-slate-700">
        Anyone using the app can see this list. Spots clear after 45 minutes.
      </p>
    </Sheet>
  );
}
