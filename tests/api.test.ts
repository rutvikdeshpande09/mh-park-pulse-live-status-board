// Exercises the real API and MongoDB. Start the app with MONGODB_URI pointing at
// a throwaway database, then: BASE_URL=http://localhost:3000 npm run test:api
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

const BASE = process.env.BASE_URL;
if (!BASE) throw new Error("Set BASE_URL to a test server");

/** A separate person: own cookie, own network address. */
function person(ip = randomUUID()) {
  let cookie = "";
  return async (method: string, path: string, body?: unknown) => {
    const res = await fetch(BASE + path, {
      method,
      headers: { "Content-Type": "application/json", "X-Forwarded-For": ip, Cookie: cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return { status: res.status, set, data: await res.json() };
  };
}

const report = (extra = {}) => ({ amenityId: "central-tennis", status: "full", note: "", onSite: true, ...extra });
const latest = (board: { reports: { amenityId: string }[] }, id: string) =>
  board.reports.find((r) => r.amenityId === id) as Record<string, unknown> | undefined;

test("a report reaches other people and locks only its author", async () => {
  const a = person();
  const b = person();
  const res = await a("POST", "/api/reports", report({ note: "  two  paddles\nup " }));
  assert.equal(res.status, 200);
  assert.match(res.set!, /HttpOnly/i);
  const seen = (await b("GET", "/api/board")).data;
  assert.equal(latest(seen, "central-tennis")?.note, "two paddles up");
  assert.deepEqual(seen.cooldowns, {});
  assert.ok((await a("GET", "/api/board")).data.cooldowns["central-tennis"] > Date.now());
  assert.equal((await a("POST", "/api/reports", report())).status, 429);
  assert.equal((await a("POST", "/api/reports", report({ amenityId: "central-basketball" }))).status, 200);
  assert.equal((await b("POST", "/api/reports", report({ status: "wide_open" }))).status, 200);
});

test("ten simultaneous taps post once", async () => {
  const a = person();
  await a("POST", "/api/reports", report());
  const all = await Promise.all(
    Array.from({ length: 10 }, () => a("POST", "/api/reports", { amenityId: "central-splash", status: "splash_on" })),
  );
  assert.equal(all.filter((r) => r.status === 200).length, 1);
  assert.equal(all.filter((r) => r.status === 429).length, 9);
});

test("bad input is refused", async () => {
  const a = person();
  const bad = [
    report({ amenityId: "nope" }),
    report({ amenityId: { $ne: null } }),
    report({ amenityId: "wicklund-tennis" }),
    report({ status: "splash_on" }),
    report({ status: { $gt: "" } }),
    report({ note: "x".repeat(101) }),
    report({ note: "see https://spam.example" }),
    [],
    null,
  ];
  for (const body of bad) assert.equal((await a("POST", "/api/reports", body)).status, 400, JSON.stringify(body));
  const rack = { amenityId: "central-tennis", name: "Al", groupSize: 2 };
  for (const extra of [{ name: " " }, { name: 5 }, { groupSize: 0 }, { groupSize: 2.5 }, { groupSize: "2" }, { amenityId: "central-picnic" }]) {
    assert.equal((await a("POST", "/api/rack", { ...rack, ...extra })).status, 400, JSON.stringify(extra));
  }
  assert.equal((await a("POST", "/api/flags", { targetId: { $ne: null } })).status, 400);
});

test("paddle rack: join once, private device id, only the owner can leave", async () => {
  const a = person();
  const b = person();
  const join = { amenityId: "central-basketball", name: "Dev", groupSize: 3, onSite: true };
  assert.equal((await a("POST", "/api/rack", join)).status, 200);
  assert.equal((await a("POST", "/api/rack", join)).status, 409);
  const [id] = (await a("GET", "/api/board")).data.myRackIds;
  const board = (await b("GET", "/api/board")).data;
  assert.deepEqual(board.myRackIds, []);
  assert.ok(!JSON.stringify(board).includes("device"));
  await b("POST", "/api/rack", { ...join, amenityId: "central-tennis" });
  await b("DELETE", `/api/rack/${id}`);
  const ids = async () => (await b("GET", "/api/board")).data.rack.map((e: { id: string }) => e.id);
  assert.ok((await ids()).includes(id));
  await a("DELETE", `/api/rack/${id}`);
  assert.ok(!(await ids()).includes(id));
});

test("two separate flags remove a note but keep the status", async () => {
  const a = person();
  await a("POST", "/api/reports", { amenityId: "central-picnic", status: "picnic_few", note: "rude" });
  const get = async () => latest((await a("GET", "/api/board")).data, "central-picnic")!;
  const { id } = await get();
  const b = person();
  await b("POST", "/api/flags", { targetId: id });
  await b("POST", "/api/flags", { targetId: id });
  assert.equal((await get()).note, "rude");
  await person()("POST", "/api/flags", { targetId: id });
  assert.equal((await get()).note, null);
  assert.equal((await get()).status, "picnic_few");
});

test("one network is capped even when it drops cookies", async () => {
  const ip = randomUUID();
  const statuses = await Promise.all(
    Array.from({ length: 65 }, () => person(ip)("POST", "/api/reports", report()).then((r) => r.status)),
  );
  assert.equal(statuses.filter((s) => s === 200).length, 60);
  assert.equal(statuses.filter((s) => s === 429).length, 5);
});
