"use client";

import { useState } from "react";
import { isOnSite } from "@/lib/geo";
import type { LocationState } from "@/lib/hooks";
import { NOTE_MAX, type ParkStore, REPORT_COOLDOWN_MS, type Snapshot } from "@/lib/store/types";
import { freshness, optionsFor } from "@/lib/status";
import type { Amenity, Park, StatusId } from "@/lib/types";
import { FlagButton } from "./FlagButton";
import { OnSiteCheck } from "./OnSiteCheck";
import { Sheet } from "./Sheet";
import { CATEGORY_ICON, PRIMARY_BUTTON, TONE_DOT } from "./ui";

interface Props {
  store: ParkStore;
  park: Park;
  initialAmenity: Amenity;
  data: Snapshot;
  now: number;
  location: LocationState;
  onClose: () => void;
  onPosted: (message: string) => void;
}

const NOTE_HINT: Record<Amenity["type"], string> = {
  court: "2 pickleball paddles up on court 3",
  splash: "Timer running every 15 mins",
  picnic: "One table free by the playground",
  field: "Match ends around 1",
};

export function CheckInSheet(props: Props) {
  const { park, initialAmenity, onClose } = props;
  const [amenity, setAmenity] = useState(initialAmenity);

  return (
    <Sheet title="Update status" subtitle={park.name} onClose={onClose}>
      {park.amenities.length > 1 && (
        <div role="group" aria-label="Amenity" className="mb-5 flex flex-wrap gap-2">
          {park.amenities.map((a) => {
            const Icon = CATEGORY_ICON[a.category];
            const active = a.id === amenity.id;
            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={active}
                onClick={() => setAmenity(a)}
                className={`flex min-h-12 items-center gap-2 rounded-full border-2 px-3.5 font-bold ${
                  active ? "border-slate-950 bg-slate-950 text-white" : "border-slate-400"
                }`}
              >
                <Icon aria-hidden className="size-5" />
                {a.name}
              </button>
            );
          })}
        </div>
      )}
      <LatestNote key={props.data.reports[amenity.id]?.id} {...props} amenity={amenity} />
      <StatusForm key={amenity.id} {...props} amenity={amenity} />
    </Sheet>
  );
}

function LatestNote({ store, amenity, data, now }: Props & { amenity: Amenity }) {
  const report = data.reports[amenity.id];
  if (!report?.note || freshness(report.createdAt, now) === "stale") return null;
  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-slate-100 px-3 py-1.5">
      <p className="min-w-0 leading-snug wrap-anywhere">“{report.note}”</p>
      <FlagButton store={store} targetId={report.id} what="note" />
    </div>
  );
}

function StatusForm({ store, park, amenity, data, now, location, onPosted }: Props & { amenity: Amenity }) {
  const [status, setStatus] = useState<StatusId | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // `now` ticks every 10 s, so cap it or a new cooldown could read as 16 min.
  const waitMs = Math.min((data.cooldowns[amenity.id] ?? 0) - now, REPORT_COOLDOWN_MS);
  if (waitMs > 0 && !busy) {
    return (
      <p className="rounded-lg bg-slate-100 p-4 text-lg leading-snug">
        You updated {amenity.name.toLowerCase()} recently. You can update it again in{" "}
        <strong>{Math.ceil(waitMs / 60_000)} min</strong>.
        {park.amenities.length > 1 && " Other amenities are still open for updates."}
      </p>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!status || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await store.submitReport({
        amenityId: amenity.id,
        status,
        note,
        onSite: isOnSite(park, location.position),
      });
      if (result.ok) onPosted(`${amenity.name} updated`);
      else setError(result.message);
    } catch {
      setError("That didn't save. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <fieldset>
        <legend className="mb-2 text-lg font-bold">{amenity.name} right now</legend>
        <div className="grid gap-2">
          {optionsFor(amenity).map((o) => (
            <label
              key={o.id}
              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border-2 border-slate-400 px-4 text-lg font-bold has-checked:border-slate-950 has-checked:bg-slate-950 has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sign"
            >
              <input
                type="radio"
                name="status"
                value={o.id}
                checked={status === o.id}
                onChange={() => setStatus(o.id)}
                className="sr-only"
              />
              <span aria-hidden className={`size-4 rounded-full ring-2 ring-white ${TONE_DOT[o.tone]}`} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-5 block">
        <span className="flex justify-between font-bold">
          Quick note (optional)
          <span className="font-medium text-slate-600 tabular-nums">
            {note.length}/{NOTE_MAX}
          </span>
        </span>
        <input
          type="text"
          value={note}
          maxLength={NOTE_MAX}
          onChange={(e) => setNote(e.target.value)}
          placeholder={NOTE_HINT[amenity.type]}
          className="mt-1.5 min-h-13 w-full rounded-lg border-2 border-slate-400 px-3 text-lg placeholder:text-slate-500"
        />
      </label>

      <div className="mt-4">
        <OnSiteCheck park={park} location={location} />
      </div>

      {error && (
        <p role="alert" className="mt-4 font-bold text-rose-700">
          {error}
        </p>
      )}
      <div className="sticky bottom-0 -mx-4 mt-2 bg-white px-4 py-3">
        <button type="submit" disabled={!status || busy} className={PRIMARY_BUTTON}>
          {busy ? "Posting" : status ? "Post update" : "Pick a status to post"}
        </button>
      </div>
    </form>
  );
}
