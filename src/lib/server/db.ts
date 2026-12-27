import "server-only";
import { type Db, MongoClient } from "mongodb";
import type { StatusId } from "../types";

export interface ReportDoc {
  _id: string;
  amenityId: string;
  status: StatusId;
  note: string | null;
  onSite: boolean;
  createdAt: Date;
}

export interface RackDoc {
  _id: string;
  amenityId: string;
  name: string;
  groupSize: number;
  onSite: boolean;
  createdAt: Date;
  expiresAt: Date;
  /** Never sent to clients. */
  device: string;
}

/** A 15 minute lock. `_id` is `device:amenity`, which makes taking it atomic. */
export interface CooldownDoc {
  _id: string;
  device: string;
  amenityId: string;
  until: Date;
}

/** Writes per network per hour. `_id` is `ipHash:hour`. */
export interface HitDoc {
  _id: string;
  count: number;
  expiresAt: Date;
}

/** One abuse report. `_id` is `target:ipHash`, so each network counts once. */
export interface FlagDoc {
  _id: string;
  targetId: string;
  createdAt: Date;
}

const DAY_S = 24 * 60 * 60;

async function connect(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    maxIdleTimeMS: 60_000,
    serverSelectionTimeoutMS: 5000,
  });
  try {
    await client.connect();
    const db = client.db("mh_park_pulse");
    // Creating an index that already exists does nothing.
    await Promise.all([
      db.collection("reports").createIndex({ amenityId: 1, createdAt: -1 }),
      db.collection("reports").createIndex({ createdAt: 1 }, { expireAfterSeconds: 30 * DAY_S }),
      db.collection("rack").createIndex({ device: 1, amenityId: 1 }, { unique: true }),
      db.collection("rack").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("cooldowns").createIndex({ device: 1 }),
      db.collection("cooldowns").createIndex({ until: 1 }, { expireAfterSeconds: 0 }),
      db.collection("hits").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("flags").createIndex({ targetId: 1 }),
      db.collection("flags").createIndex({ createdAt: 1 }, { expireAfterSeconds: 30 * DAY_S }),
    ]);
    return db;
  } catch (err) {
    await client.close();
    throw err;
  }
}

// Kept on globalThis so dev reloads reuse one connection pool.
const cache = globalThis as { mhppDb?: Promise<Db> };

export async function collections() {
  cache.mhppDb ??= connect().catch((err) => {
    cache.mhppDb = undefined; // Let the next request retry.
    throw err;
  });
  const db = await cache.mhppDb;
  return {
    reports: db.collection<ReportDoc>("reports"),
    rack: db.collection<RackDoc>("rack"),
    cooldowns: db.collection<CooldownDoc>("cooldowns"),
    hits: db.collection<HitDoc>("hits"),
    flags: db.collection<FlagDoc>("flags"),
  };
}

export function isDuplicateKey(err: unknown): boolean {
  return (err as { code?: unknown } | null)?.code === 11000;
}
