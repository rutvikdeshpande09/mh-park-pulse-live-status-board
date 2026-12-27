import { connection } from "next/server";
import { Suspense } from "react";
import { ParkBoard } from "@/components/ParkBoard";
import { SignHeader } from "@/components/SignHeader";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-dvh max-w-md bg-slate-100">
          <SignHeader weather={{ status: "loading" }} />
        </div>
      }
    >
      <Board />
    </Suspense>
  );
}

async function Board() {
  await connection(); // Read the environment when serving, not when building.
  return <ParkBoard mode={process.env.MONGODB_URI ? "live" : "demo"} />;
}
