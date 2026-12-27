import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { collections } from "./db";

const DEVICE_COOKIE = "mhpp_device";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const HOUR = 60 * 60_000;
/** Generous, because a whole park can share one carrier or Wi-Fi address. */
const WRITES_PER_HOUR = 60;

/** An error whose message is safe and useful to show the person. */
export class UserError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Runs a handler, turning failures into JSON without leaking details. */
export async function respond(handler: () => Promise<unknown>): Promise<Response> {
  await connection(); // Outside the try: during a build this stops prerendering.
  const init = { headers: { "Cache-Control": "no-store" } };
  try {
    return Response.json((await handler()) ?? { ok: true }, init);
  } catch (err) {
    if (err instanceof UserError) {
      return Response.json({ error: err.message }, { ...init, status: err.status });
    }
    console.error("API request failed", err);
    return Response.json({ error: "Something went wrong. Try again." }, { ...init, status: 500 });
  }
}

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new UserError(400, "Invalid request.");
  }
  return body as Record<string, unknown>;
}

export async function readDevice(): Promise<string | null> {
  const value = (await cookies()).get(DEVICE_COOKIE)?.value;
  return value && UUID.test(value) ? value : null;
}

/** Random id in a cookie that page scripts can't read. Not a fingerprint. */
export async function ensureDevice(): Promise<string> {
  const existing = await readDevice();
  if (existing) return existing;
  const id = randomUUID();
  (await cookies()).set(DEVICE_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 365 * 24 * 60 * 60,
    path: "/",
  });
  return id;
}

/** Keyed hash, so stored values can't be turned back into addresses. */
export async function ipHash(): Promise<string> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return createHmac("sha256", process.env.MONGODB_URI!).update(ip).digest("base64url").slice(0, 22);
}

/** Clearing cookies resets the per-device limit, so cap each network as well. */
export async function limitWrites(): Promise<void> {
  const { hits } = await collections();
  const hour = Math.floor(Date.now() / HOUR);
  const doc = await hits.findOneAndUpdate(
    { _id: `${await ipHash()}:${hour}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((hour + 1) * HOUR) } },
    { upsert: true, returnDocument: "after" },
  );
  if (doc && doc.count > WRITES_PER_HOUR) {
    throw new UserError(429, "Too many updates from this network. Try again in an hour.");
  }
}
