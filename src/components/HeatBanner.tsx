import { ThermometerSun } from "lucide-react";

export function HeatBanner({ tempF, onShowSplash }: { tempF: number; onShowSplash: () => void }) {
  return (
    <section aria-label="Heat advisory" className="bg-amber-400 px-4 py-3">
      <div className="flex gap-3">
        <ThermometerSun aria-hidden className="mt-0.5 size-7 shrink-0" />
        <div>
          <h2 className="text-lg leading-tight font-extrabold">High heat, splash pad weather</h2>
          <p className="mt-0.5 leading-snug font-medium">
            It&apos;s {tempF}°F. Bring water, find shade, and feel the slide before kids use it.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onShowSplash}
        className="mt-3 min-h-12 w-full rounded-lg bg-slate-950 px-4 font-bold text-white"
      >
        Check the splash pad
      </button>
    </section>
  );
}
