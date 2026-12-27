export type AmenityType = "court" | "splash" | "picnic" | "field";

export type Category = "splash" | "tennis" | "basketball" | "field" | "picnic";
export type Filter = "all" | Category;

export interface Amenity {
  id: string;
  name: string;
  type: AmenityType;
  category: Category;
  /** Number of courts or pavilions, when known. */
  count?: number;
  seasonal?: boolean;
}

export interface Park {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  /** How close (in meters) a phone must be to count as on-site. */
  radiusM: number;
  amenities: Amenity[];
  /** Fixed features that have no live status. */
  also: string[];
}

export type StatusId =
  | "wide_open"
  | "some_open"
  | "full"
  | "full_queue"
  | "court_closed"
  | "splash_on"
  | "splash_off"
  | "splash_maintenance"
  | "picnic_plenty"
  | "picnic_few"
  | "picnic_taken"
  | "field_open"
  | "field_reserved"
  | "field_closed";

export interface Report {
  id: string;
  amenityId: string;
  status: StatusId;
  note: string | null;
  onSite: boolean;
  createdAt: number;
  demo?: boolean;
}

export interface RackEntry {
  id: string;
  amenityId: string;
  name: string;
  groupSize: number;
  onSite: boolean;
  createdAt: number;
  expiresAt: number;
  demo?: boolean;
}
