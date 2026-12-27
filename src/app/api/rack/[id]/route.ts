import { collections } from "@/lib/server/db";
import { readDevice, respond } from "@/lib/server/http";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/rack/[id]">) {
  return respond(async () => {
    const { id } = await ctx.params;
    const device = await readDevice();
    // Only the device that joined can leave. Already gone counts as success.
    if (device) await (await collections()).rack.deleteOne({ _id: id, device });
  });
}
