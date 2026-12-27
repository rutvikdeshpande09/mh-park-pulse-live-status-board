import { AMENITIES } from "../parks";
import { optionsFor } from "../status";
import type { RackEntry, Report, StatusId } from "../types";
import { newId } from "./storage";
import { RACK_TTL_MS } from "./types";

const MIN = 60_000;

// [amenity, status, minutes ago, on-site, note]. Covers every freshness band
// and leaves hansen-court unreported to show the empty state.
const REPORTS: [string, StatusId, number, boolean, string | null][] = [
  ["central-splash", "splash_on", 6, true, "Splash pad timer running every 15 mins"],
  ["central-tennis", "some_open", 12, true, "2 pickleball paddles up on court 3"],
  ["central-basketball", "full_queue", 4, true, "Full court run, next team has winners"],
  ["central-field", "field_reserved", 48, false, "Cricket match until about 1"],
  ["central-picnic", "picnic_few", 22, true, "Birthday party at the big one"],
  ["wicklund-basketball", "wide_open", 9, true, null],
  ["wicklund-tennis", "full", 17, true, "One group, no one waiting"],
  ["wicklund-picnic", "picnic_plenty", 41, false, null],
  ["wicklund-field", "field_open", 73, false, null],
  ["bethany-basketball", "wide_open", 35, true, null],
  ["bethany-picnic", "picnic_plenty", 66, false, null],
  ["questa-tennis", "full_queue", 8, true, "Doubles rotating, bring your own balls"],
  ["questa-picnic", "picnic_taken", 14, true, null],
  ["altamont-basketball", "court_closed", 58, true, "Puddles near the hoop"],
  ["altamont-picnic", "picnic_plenty", 58, true, null],
  ["cordes-field", "field_open", 26, false, "Lots of room for kites"],
  ["cordes-picnic", "picnic_plenty", 26, false, null],
  ["hansen-picnic", "picnic_few", 130, false, null],
  ["college-picnic", "picnic_plenty", 215, false, null],
  ["college-field", "field_open", 215, false, null],
];

const RACK: [string, string, number, number][] = [
  ["central-basketball", "Dev", 3, 14],
  ["central-basketball", "M.R.", 2, 9],
  ["questa-tennis", "Priya", 2, 11],
  ["questa-tennis", "Sam", 2, 5],
];

const isLive = (amenityId: string) => AMENITIES.some((a) => a.id === amenityId);

export function demoReports(now: number): Report[] {
  return REPORTS.filter(([id]) => isLive(id)).map(([amenityId, status, minsAgo, onSite, note]) => ({
    id: newId(),
    amenityId,
    status,
    note,
    onSite,
    createdAt: now - minsAgo * MIN,
    demo: true,
  }));
}

export function demoRack(now: number): RackEntry[] {
  return RACK.filter(([id]) => isLive(id)).map(([amenityId, name, groupSize, minsAgo]) => ({
    id: newId(),
    amenityId,
    name,
    groupSize,
    onSite: true,
    createdAt: now - minsAgo * MIN,
    expiresAt: now - minsAgo * MIN + RACK_TTL_MS,
    demo: true,
  }));
}

export function randomReport(now: number): Report {
  const amenity = AMENITIES[Math.floor(Math.random() * AMENITIES.length)];
  const options = optionsFor(amenity);
  return {
    id: newId(),
    amenityId: amenity.id,
    status: options[Math.floor(Math.random() * options.length)].id,
    note: null,
    onSite: Math.random() < 0.7,
    createdAt: now,
    demo: true,
  };
}
