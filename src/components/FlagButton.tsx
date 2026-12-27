"use client";

import { Flag } from "lucide-react";
import { useState } from "react";
import type { ParkStore } from "@/lib/store/types";

/** Lets anyone report an abusive note or name. */
export function FlagButton({
  store,
  targetId,
  what,
}: {
  store: ParkStore;
  targetId: string;
  what: "note" | "name";
}) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  if (state === "done") return <span className="text-sm font-bold">Reported</span>;
  return (
    <button
      type="button"
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        const result = await store.flag(targetId);
        setState(result.ok ? "done" : "failed");
      }}
      className="flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-bold text-slate-700 underline"
    >
      <Flag aria-hidden className="size-4" />
      {state === "failed" ? "Couldn't report, retry" : `Report ${what}`}
    </button>
  );
}
