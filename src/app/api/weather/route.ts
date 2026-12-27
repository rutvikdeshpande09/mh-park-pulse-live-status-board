import { connection } from "next/server";
import { fetchWeather } from "@/lib/weather";

export async function GET() {
  await connection(); // Never prerender: a failed build-time fetch would get baked in.
  try {
    return Response.json(await fetchWeather());
  } catch (err) {
    console.error("Weather fetch failed", err);
    return Response.json({ error: "Weather unavailable" }, { status: 502 });
  }
}
