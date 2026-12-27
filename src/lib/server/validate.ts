import { AMENITIES } from "../parks";
import { optionsFor } from "../status";
import type { Amenity, StatusId } from "../types";
import { UserError } from "./http";

export function parseAmenity(value: unknown): Amenity {
  const amenity = AMENITIES.find((a) => a.id === value);
  if (!amenity) throw new UserError(400, "Unknown amenity.");
  return amenity;
}

export function parseStatus(amenity: Amenity, value: unknown): StatusId {
  const option = optionsFor(amenity).find((o) => o.id === value);
  if (!option) throw new UserError(400, "That status doesn't fit this amenity.");
  return option.id;
}

export function parseText(value: unknown, max: number, label: string): string {
  if (typeof value !== "string") throw new UserError(400, `${label} must be text.`);
  const text = value.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim();
  if (text.length > max) throw new UserError(400, `${label} is over ${max} characters.`);
  if (/https?:|www\./i.test(text)) throw new UserError(400, `${label} can't include links.`);
  return text;
}
