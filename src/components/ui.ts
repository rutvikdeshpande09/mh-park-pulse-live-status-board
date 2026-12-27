import { Basketball, Droplets, LandPlot, type LucideIcon, TennisBall, Umbrella } from "lucide-react";
import type { CrowdLevel, Freshness, Tone } from "@/lib/status";
import type { Category } from "@/lib/types";

export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  splash: Droplets,
  tennis: TennisBall,
  basketball: Basketball,
  field: LandPlot,
  picnic: Umbrella,
};

export const TONE_PILL: Record<Tone, string> = {
  good: "bg-emerald-700 text-white",
  warn: "bg-amber-400 text-slate-950",
  bad: "bg-rose-700 text-white",
  off: "bg-slate-700 text-white",
};

export const TONE_DOT: Record<Tone, string> = {
  good: "bg-emerald-600",
  warn: "bg-amber-400",
  bad: "bg-rose-600",
  off: "bg-slate-600",
};

export const CROWD_BADGE: Record<CrowdLevel, string> = {
  Quiet: TONE_PILL.good,
  Moderate: TONE_PILL.warn,
  Packed: TONE_PILL.bad,
};

export const FRESHNESS_TEXT: Record<Freshness, string> = {
  fresh: "text-emerald-800",
  aging: "text-amber-800",
  stale: "text-slate-600",
};

export const FRESHNESS_DOT: Record<Freshness, string> = {
  fresh: "bg-emerald-600",
  aging: "bg-amber-500",
  stale: "bg-slate-400",
};

export const PRIMARY_BUTTON =
  "flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-sign px-4 text-lg font-bold text-white active:bg-sign-deep disabled:bg-slate-300 disabled:text-slate-600";
