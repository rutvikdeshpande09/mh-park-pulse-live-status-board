import { ChevronRight, Users } from "lucide-react";
import { formatDistance } from "@/lib/geo";
import type { Snapshot } from "@/lib/store/types";
import { crowdLevel, freshness, pillText, statusDef, timeAgo } from "@/lib/status";
import type { Amenity, Park, RackEntry, Report } from "@/lib/types";
import { SiteBadge } from "./SiteBadge";
import {
  CATEGORY_ICON,
  CROWD_BADGE,
  FRESHNESS_DOT,
  FRESHNESS_TEXT,
  PRIMARY_BUTTON,
  TONE_PILL,
} from "./ui";

interface Props {
  park: Park;
  /** The amenities that match the current filter. */
  amenities: Amenity[];
  data: Snapshot;
  now: number;
  distanceM: number | null;
  onUpdate: (amenity: Amenity) => void;
  onRack: (amenity: Amenity) => void;
}

export function ParkCard({ park, amenities, data, now, distanceM, onUpdate, onRack }: Props) {
  const allReports = park.amenities.flatMap((a) => data.reports[a.id] ?? []);
  const crowd = crowdLevel(allReports, now);
  const latest = Math.max(0, ...amenities.map((a) => data.reports[a.id]?.createdAt ?? 0));
  const age = freshness(latest, now);

  return (
    <li className="overflow-hidden rounded-xl border-2 border-slate-300 bg-white">
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl leading-tight font-extrabold">{park.name}</h2>
          <span
            className={`shrink-0 rounded-md px-2.5 pt-1.5 pb-1 leading-none font-bold ${
              crowd ? CROWD_BADGE[crowd] : "bg-slate-200 text-slate-700"
            }`}
          >
            {crowd ?? "Crowd unknown"}
          </span>
        </div>
        <p className="mt-1 text-slate-700">
          {park.area}
          {distanceM !== null && (distanceM <= park.radiusM ? ", you're here" : `, ${formatDistance(distanceM)}`)}
        </p>
        <p className={`mt-1 flex items-center gap-2 font-bold ${FRESHNESS_TEXT[age]}`}>
          <span aria-hidden className={`size-2.5 rounded-full ${FRESHNESS_DOT[age]}`} />
          {latest === 0
            ? "No reports yet"
            : age === "stale"
              ? `Needs update, last report ${timeAgo(latest, now)}`
              : `Updated ${timeAgo(latest, now)}`}
        </p>
      </div>

      <ul className="border-t-2 border-slate-200">
        {amenities.map((amenity) => (
          <li key={amenity.id} className="border-b-2 border-slate-200">
            <AmenityRow
              amenity={amenity}
              report={data.reports[amenity.id]}
              now={now}
              onClick={() => onUpdate(amenity)}
            />
            {amenity.type === "court" && (
              <RackRow
                court={amenity.name}
                entries={data.rack.filter((e) => e.amenityId === amenity.id && e.expiresAt > now)}
                onClick={() => onRack(amenity)}
              />
            )}
          </li>
        ))}
      </ul>

      <div className="p-4">
        <button type="button" onClick={() => onUpdate(amenities[0])} className={PRIMARY_BUTTON}>
          Update status
        </button>
        <p className="mt-3 text-slate-700">Also here: {park.also.join(", ").toLowerCase()}</p>
      </div>
    </li>
  );
}

function AmenityRow({
  amenity,
  report,
  now,
  onClick,
}: {
  amenity: Amenity;
  report: Report | undefined;
  now: number;
  onClick: () => void;
}) {
  const Icon = CATEGORY_ICON[amenity.category];
  const age = report ? freshness(report.createdAt, now) : "stale";
  const current = report && age !== "stale";

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-16 w-full gap-3 px-4 py-3 text-left active:bg-slate-100"
    >
      <Icon aria-hidden className="mt-0.5 size-6 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="text-lg leading-tight font-bold">
            {amenity.name}
            {amenity.seasonal && (
              <span className="block text-sm font-medium text-slate-600">Seasonal</span>
            )}
          </span>
          <span
            className={`shrink-0 rounded-md px-2.5 pt-1.5 pb-1 leading-none font-bold ${
              current ? TONE_PILL[statusDef(report.status).tone] : "bg-slate-200 text-slate-700"
            }`}
          >
            {current ? pillText(amenity, report.status) : report ? "Needs update" : "No report"}
          </span>
        </span>
        {report && (
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
            <span className={`font-bold ${FRESHNESS_TEXT[age]}`}>
              {current
                ? timeAgo(report.createdAt, now)
                : `Was ${pillText(amenity, report.status)}, ${timeAgo(report.createdAt, now)}`}
            </span>
            <SiteBadge onSite={report.onSite} />
          </span>
        )}
        {current && report.note && (
          <span className="mt-1 block leading-snug wrap-anywhere text-slate-800">
            “{report.note}”
          </span>
        )}
      </span>
    </button>
  );
}

function RackRow({
  court,
  entries,
  onClick,
}: {
  court: string;
  entries: RackEntry[];
  onClick: () => void;
}) {
  const players = entries.reduce((sum, e) => sum + e.groupSize, 0);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Paddle rack for ${court}, ${players} waiting`}
      className={`flex min-h-12 w-full items-center gap-3 border-t border-slate-200 px-4 py-2 text-left font-bold ${
        players ? "bg-sky-100 active:bg-sky-200" : "bg-slate-50 active:bg-slate-200"
      }`}
    >
      <Users aria-hidden className="size-6 shrink-0" />
      <span className="flex-1 leading-tight">
        {players
          ? `Paddle rack: ${players} ${players === 1 ? "player" : "players"} waiting`
          : "Join digital paddle rack"}
      </span>
      <ChevronRight aria-hidden className="size-5" />
    </button>
  );
}
