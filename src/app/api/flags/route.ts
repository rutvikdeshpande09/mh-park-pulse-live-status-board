import { collections, isDuplicateKey } from "@/lib/server/db";
import { ipHash, limitWrites, readBody, respond, UserError } from "@/lib/server/http";
import { FLAGS_TO_HIDE } from "@/lib/store/types";

/** Reports a note or a rack name. Enough separate reports remove it. */
export async function POST(request: Request) {
  return respond(async () => {
    const { targetId } = await readBody(request);
    if (typeof targetId !== "string") throw new UserError(400, "Invalid request.");
    await limitWrites();
    const { reports, rack, flags } = await collections();
    const [report, entry] = await Promise.all([
      reports.findOne({ _id: targetId }),
      rack.findOne({ _id: targetId }),
    ]);
    if (!report && !entry) throw new UserError(404, "That's already gone.");

    try {
      await flags.insertOne({
        _id: `${targetId}:${await ipHash()}`,
        targetId,
        createdAt: new Date(),
      });
    } catch (err) {
      if (!isDuplicateKey(err)) throw err; // A repeat report is fine; it counts once.
    }
    if ((await flags.countDocuments({ targetId })) >= FLAGS_TO_HIDE) {
      // Keep the status itself: only the free text can be abusive.
      await reports.updateOne({ _id: targetId }, { $set: { note: null } });
      await rack.deleteOne({ _id: targetId });
    }
  });
}
