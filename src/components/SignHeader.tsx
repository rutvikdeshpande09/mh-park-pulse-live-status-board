import { Sun } from "lucide-react";
import type { WeatherState } from "@/lib/hooks";

function uvLabel(uv: number): string {
  if (uv >= 11) return "extreme";
  if (uv >= 8) return "very high";
  if (uv >= 6) return "high";
  if (uv >= 3) return "moderate";
  return "low";
}

export function SignHeader({ weather }: { weather: WeatherState }) {
  return (
    <header className="bg-sign p-1.5 text-white">
      <div className="flex items-center justify-between gap-4 rounded-xl border-[3px] border-white px-4 pt-3.5 pb-3">
        <div>
          <h1 className="text-[1.7rem] leading-none font-extrabold tracking-tight">
            MH Park Pulse
          </h1>
          <p className="mt-1.5 leading-tight font-semibold">Mountain House, CA</p>
        </div>
        <div className="shrink-0 text-right" aria-live="polite">
          {weather.status === "ready" && (
            <>
              <p className="text-3xl leading-none font-extrabold tabular-nums">
                {weather.tempF}°F
              </p>
              {weather.uv !== null && (
                <p className="mt-1 flex items-center justify-end gap-1 text-sm font-semibold">
                  <Sun aria-hidden className="size-4" /> UV {weather.uv}, {uvLabel(weather.uv)}
                </p>
              )}
            </>
          )}
          {weather.status === "loading" && <p className="text-sm font-semibold">Loading weather</p>}
          {weather.status === "error" && (
            <p className="max-w-24 text-sm leading-tight font-semibold">Weather unavailable</p>
          )}
        </div>
      </div>
    </header>
  );
}
