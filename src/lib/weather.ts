export interface Weather {
  tempF: number;
  uv: number | null;
}

export const HIGH_HEAT_F = 85;

const FORECAST_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=37.7749&longitude=-121.5441" +
  "&current=temperature_2m,uv_index&temperature_unit=fahrenheit&timezone=America%2FLos_Angeles";

/** Current Mountain House weather, shared across visitors for 10 minutes. */
export async function fetchWeather(): Promise<Weather> {
  const res = await fetch(FORECAST_URL, {
    next: { revalidate: 600 },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Open-Meteo responded ${res.status}`);
  return parseWeather(await res.json());
}

export function parseWeather(body: unknown): Weather {
  const current = (body as { current?: { temperature_2m?: unknown; uv_index?: unknown } })?.current;
  if (typeof current?.temperature_2m !== "number") throw new Error("Unexpected Open-Meteo response");
  return {
    tempF: Math.round(current.temperature_2m),
    uv: typeof current.uv_index === "number" ? Math.round(current.uv_index) : null,
  };
}
