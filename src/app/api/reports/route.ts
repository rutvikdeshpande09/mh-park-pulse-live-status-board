import { randomUUID } from "node:crypto";
import { collections, isDuplicateKey } from "@/lib/server/db";
import { ensureDevice, limitWrites, readBody, respond, UserError } from "@/lib/server/http";
import { parseAmenity, parseStatus, parseText } from "@/lib/server/validate";
import { NOTE_MAX, REPORT_COOLDOWN_MS } from "@/lib/store/types";

export async function POST(request: Request) {
  return respond(async () => {
    const body = await readBody(request);
    const amenity = parseAmenity(body.amenityId);
    const status = parseStatus(amenity, body.status);
    const note = parseText(body.note ?? "", NOTE_MAX, "Note") || null;

    await limitWrites();
    const device = await ensureDevice();
    const { reports, cooldowns } = await collections();
    const now = new Date();
    const lockId = `${device}:${amenity.id}`;

    // Matches only an expired lock. If a live one exists the upsert collides on
    // _id, so two quick taps can't both get through.
    try {
      await cooldowns.updateOne(
        { _id: lockId, until: { $lte: now } },
        {
          $set: {
            until: new Date(now.getTime() + REPORT_COOLDOWN_MS),
            device,
            amenityId: amenity.id,
          },
        },
        { upsert: true },
      );
    } catch (err) {
      if (!isDuplicateKey(err)) throw err;
      throw new UserError(429, "You updated this one in the last 15 minutes.");
    }

    try {
      await reports.insertOne({
        _id: randomUUID(),
        amenityId: amenity.id,
        status,
        note,
        onSite: body.onSite === true,
        createdAt: now,
      });
    } catch (err) {
      await cooldowns.deleteOne({ _id: lockId }); // Nothing was posted, so don't lock them out.
      throw err;
    }
  });
}
