import assert from "node:assert/strict";
import test from "node:test";
import { formatDistance, haversineM, isOnSite } from "../src/lib/geo.ts";
import { AMENITIES, PARKS } from "../src/lib/parks.ts";
import { crowdLevel, freshness, optionsFor, timeAgo } from "../src/lib/status.ts";
import type { Report, StatusId } from "../src/lib/types.ts";
import { parseWeather } from "../src/lib/weather.ts";

const MIN = 60_000;
const NOW = 1_800_000_000_000;
const report = (status: StatusId, minsAgo: number): Report => ({
  id: "x", amenityId: "a", status, note: null, onSite: false, createdAt: NOW - minsAgo * MIN,
});

test("freshness decays at 30 and 90 minutes", () => {
  assert.equal(freshness(NOW - 29.9 * MIN, NOW), "fresh");
  assert.equal(freshness(NOW - 30 * MIN, NOW), "aging");
  assert.equal(freshness(NOW - 90 * MIN, NOW), "aging");
  assert.equal(freshness(NOW - 90.1 * MIN, NOW), "stale");
});

test("timeAgo", () => {
  assert.equal(timeAgo(NOW + 5000, NOW), "just now");
  assert.equal(timeAgo(NOW - MIN, NOW), "1 min ago");
  assert.equal(timeAgo(NOW - 6 * MIN, NOW), "6 mins ago");
  assert.equal(timeAgo(NOW - 125 * MIN, NOW), "2 hrs ago");
});

test("crowd level ignores stale reports and never guesses", () => {
  assert.equal(crowdLevel([], NOW), null);
  assert.equal(crowdLevel([report("full_queue", 120)], NOW), null);
  assert.equal(crowdLevel([report("splash_on", 1)], NOW), null);
  assert.equal(crowdLevel([report("wide_open", 1)], NOW), "Quiet");
  assert.equal(crowdLevel([report("full_queue", 1), report("wide_open", 1)], NOW), "Moderate");
  assert.equal(crowdLevel([report("full_queue", 1), report("picnic_taken", 1)], NOW), "Packed");
});

test("single courts don't offer '1-2 open'", () => {
  for (const a of AMENITIES.filter((x) => x.type === "court")) {
    assert.equal(optionsFor(a).some((o) => o.id === "some_open"), a.count !== 1, a.id);
  }
});

test("distance and on-site check", () => {
  const park = PARKS[0];
  const north = (m: number) => ({ lat: park.lat + m / 111_195, lng: park.lng });
  assert.ok(Math.abs(haversineM(park, north(1000)) - 1000) < 2);
  assert.equal(isOnSite(park, { ...north(50), accuracyM: 10 }), true);
  assert.equal(isOnSite(park, { ...north(5000), accuracyM: 10 }), false);
  assert.equal(isOnSite(park, { ...north(0), accuracyM: 3000 }), false);
  assert.equal(isOnSite(park, null), false);
  assert.equal(formatDistance(1609.344), "1.0 mi away");
});

test("weather parsing", () => {
  assert.deepEqual(parseWeather({ current: { temperature_2m: 85.6, uv_index: 7.4 } }), { tempF: 86, uv: 7 });
  assert.deepEqual(parseWeather({ current: { temperature_2m: 50 } }), { tempF: 50, uv: null });
  assert.throws(() => parseWeather({}));
});

test("amenity ids are unique", () => {
  assert.equal(new Set(AMENITIES.map((a) => a.id)).size, AMENITIES.length);
});
