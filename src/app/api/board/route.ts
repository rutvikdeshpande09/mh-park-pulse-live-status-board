import { collections, type ReportDoc } from "@/lib/server/db";
import { readDevice, respond } from "@/lib/server/http";
import type { Board } from "@/lib/store/types";

export async function GET() {
  return respond(async (): Promise<Board> => {
    const device = await readDevice();
    const now = new Date();
    const { reports, rack, cooldowns } = await collections();
    const [latest, entries, locks] = await Promise.all([
      reports
        .aggregate<ReportDoc>([
          { $sort: { amenityId: 1, createdAt: -1 } },
          { $group: { _id: "$amenityId", doc: { $first: "$$ROOT" } } },
          { $replaceRoot: { newRoot: "$doc" } },
        ])
        .toArray(),
      // The TTL index deletes about once a minute, so filter as well.
      rack.find({ expiresAt: { $gt: now } }).sort({ createdAt: 1 }).limit(200).toArray(),
      device ? cooldowns.find({ device, until: { $gt: now } }).toArray() : [],
    ]);

    return {
      reports: latest.map((r) => ({
        id: r._id,
        amenityId: r.amenityId,
        status: r.status,
        note: r.note,
        onSite: r.onSite,
        createdAt: r.createdAt.getTime(),
      })),
      rack: entries.map((e) => ({
        id: e._id,
        amenityId: e.amenityId,
        name: e.name,
        groupSize: e.groupSize,
        onSite: e.onSite,
        createdAt: e.createdAt.getTime(),
        expiresAt: e.expiresAt.getTime(),
      })),
      cooldowns: Object.fromEntries(locks.map((l) => [l.amenityId, l.until.getTime()])),
      myRackIds: entries.filter((e) => e.device === device).map((e) => e._id),
    };
  });
}
