import type { Amenity, Park } from "./types";

// Park centers come from OpenStreetMap, via Overture Maps 2026-12-16.
// radiusM is roughly each park's half-diagonal.
//
// Amenity ids are stored with every report, so renaming one orphans its history.
const ALL_PARKS: Park[] = [
  {
    id: "central",
    name: "Central Community Park",
    area: "Central Pkwy",
    lat: 37.78071,
    lng: -121.54095,
    radiusM: 300,
    amenities: [
      { id: "central-splash", name: "Splash pad", type: "splash", category: "splash", seasonal: true },
      { id: "central-tennis", name: "Tennis courts", type: "court", category: "tennis", count: 4 },
      { id: "central-basketball", name: "Basketball courts", type: "court", category: "basketball", count: 2 },
      { id: "central-field", name: "Cricket / soccer fields", type: "field", category: "field" },
      { id: "central-picnic", name: "Covered pavilions", type: "picnic", category: "picnic", count: 4 },
    ],
    also: ["Playground", "Restrooms"],
  },
  {
    id: "wicklund",
    name: "Wicklund Village Park",
    area: "Wicklund",
    lat: 37.77187,
    lng: -121.53798,
    radiusM: 160,
    amenities: [
      { id: "wicklund-basketball", name: "Basketball court", type: "court", category: "basketball", count: 1 },
      { id: "wicklund-tennis", name: "Tennis court", type: "court", category: "tennis", count: 1 },
      { id: "wicklund-picnic", name: "Covered picnic tables", type: "picnic", category: "picnic" },
      { id: "wicklund-field", name: "Open turf", type: "field", category: "field" },
    ],
    also: ["Playground"],
  },
  {
    id: "bethany",
    name: "Bethany Village Park",
    area: "Bethany",
    lat: 37.77423,
    lng: -121.54917,
    radiusM: 160,
    amenities: [
      { id: "bethany-basketball", name: "Basketball half-court", type: "court", category: "basketball", count: 1 },
      { id: "bethany-picnic", name: "Picnic shelter", type: "picnic", category: "picnic" },
    ],
    also: ["Playground", "Walking loop"],
  },
  {
    id: "questa",
    name: "Questa Village Park",
    area: "Questa",
    lat: 37.79027,
    lng: -121.5507,
    radiusM: 170,
    amenities: [
      { id: "questa-tennis", name: "Tennis / pickleball court", type: "court", category: "tennis", count: 1 },
      { id: "questa-picnic", name: "Shaded picnic tables", type: "picnic", category: "picnic" },
    ],
    also: ["Playground"],
  },
  {
    id: "altamont",
    name: "Altamont Village Park",
    area: "Altamont",
    lat: 37.78229,
    lng: -121.54835,
    radiusM: 160,
    amenities: [
      { id: "altamont-basketball", name: "Basketball court", type: "court", category: "basketball", count: 1 },
      { id: "altamont-picnic", name: "Covered picnic area", type: "picnic", category: "picnic" },
    ],
    also: ["Playground"],
  },
  {
    id: "cordes",
    name: "Cordes Village Park",
    area: "Cordes",
    lat: 37.76193,
    lng: -121.54249,
    radiusM: 160,
    amenities: [
      { id: "cordes-field", name: "Open field", type: "field", category: "field" },
      { id: "cordes-picnic", name: "Picnic tables", type: "picnic", category: "picnic" },
    ],
    also: ["Playground"],
  },
  {
    id: "hansen",
    name: "Hansen Village Park",
    area: "Hansen",
    lat: 37.76268,
    lng: -121.55302,
    radiusM: 160,
    amenities: [
      // "Sport court" doesn't say which sport; filed under basketball.
      { id: "hansen-court", name: "Sport court", type: "court", category: "basketball", count: 1 },
      { id: "hansen-picnic", name: "Shaded seating", type: "picnic", category: "picnic" },
    ],
    also: ["Playground"],
  },
  {
    id: "college",
    name: "College Park",
    area: "College Park",
    // Unconfirmed: no mapped park has this name. This is Costa Park, the one in
    // the College Park neighborhood.
    lat: 37.75317,
    lng: -121.54069,
    radiusM: 160,
    amenities: [
      { id: "college-picnic", name: "Picnic area", type: "picnic", category: "picnic" },
      { id: "college-field", name: "Lawn", type: "field", category: "field" },
    ],
    also: ["Playground"],
  },
];

/** Parks that are live. Add an id here to launch another one. */
const LAUNCHED = ["central"];

export const PARKS: Park[] = ALL_PARKS.filter((p) => LAUNCHED.includes(p.id));

export const AMENITIES: Amenity[] = PARKS.flatMap((p) => p.amenities);
