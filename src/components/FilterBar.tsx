import { LayoutGrid } from "lucide-react";
import { AMENITIES, PARKS } from "@/lib/parks";
import type { Filter } from "@/lib/types";
import { CATEGORY_ICON } from "./ui";

const ALL_FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: PARKS.length > 1 ? "All parks" : "Everything" },
  { id: "splash", label: "Splash pad" },
  { id: "tennis", label: "Tennis / pickleball" },
  { id: "basketball", label: "Basketball" },
  { id: "field", label: "Cricket / turf" },
  { id: "picnic", label: "Picnic shade" },
];

const FILTERS = ALL_FILTERS.filter(
  ({ id }) => id === "all" || AMENITIES.some((a) => a.category === id),
);

export function FilterBar({ value, onChange }: { value: Filter; onChange: (f: Filter) => void }) {
  return (
    <nav
      aria-label="Filter parks"
      className="no-scrollbar sticky top-0 z-10 flex gap-2 overflow-x-auto border-b-2 border-slate-300 bg-white px-3 py-2.5"
    >
      {FILTERS.map(({ id, label }) => {
        const Icon = id === "all" ? LayoutGrid : CATEGORY_ICON[id];
        const active = id === value;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={(e) => {
              onChange(id);
              e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" });
            }}
            className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 px-4 font-bold ${
              active
                ? "border-slate-950 bg-slate-950 text-white"
                : "border-slate-400 bg-white text-slate-950"
            }`}
          >
            <Icon aria-hidden className="size-5" />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
