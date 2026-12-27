import { randomUUID } from "node:crypto";
import { collections, isDuplicateKey } from "@/lib/server/db";
import { ensureDevice, limitWrites, readBody, respond, UserError } from "@/lib/server/http";
import { parseAmenity, parseText } from "@/lib/server/validate";
import { GROUP_MAX, NAME_MAX, RACK_TTL_MS } from "@/lib/store/types";

export async function POST(request: Request) {
  return respond(async () => {
    const body = await readBody(request);
    const amenity = parseAmenity(body.amenityId);
    if (amenity.type !== "court") throw new UserError(400, "Only courts have a paddle rack.");
    const name = parseText(body.name, NAME_MAX, "Name");
    if (!name) throw new UserError(400, "Enter a first name or initials.");
    const groupSize = body.groupSize;
    if (
      typeof groupSize !== "number" ||
      !Number.isInteger(groupSize) ||
      groupSize < 1 ||
      groupSize > GROUP_MAX
    ) {
      throw new UserError(400, `Group size must be 1 to ${GROUP_MAX}.`);
    }

    await limitWrites();
    const device = await ensureDevice();
    const { rack } = await collections();
    const now = new Date();
    // An expired entry can outlive its time by a minute and block the unique index.
    await rack.deleteOne({ device, amenityId: amenity.id, expiresAt: { $lte: now } });
    try {
      await rack.insertOne({
        _id: randomUUID(),
        amenityId: amenity.id,
        name,
        groupSize,
        onSite: body.onSite === true,
        createdAt: now,
        expiresAt: new Date(now.getTime() + RACK_TTL_MS),
        device,
      });
    } catch (err) {
      if (isDuplicateKey(err)) throw new UserError(409, "You're already on this rack.");
      throw err;
    }
  });
}
