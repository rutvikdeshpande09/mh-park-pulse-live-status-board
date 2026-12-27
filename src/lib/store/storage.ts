// localStorage can throw (private browsing, blocked storage, full quota).
// Fall back to memory so the app still works for the current visit.
const memory = new Map<string, string>();

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key) ?? memory.get(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    const raw = memory.get(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  }
}

export function writeJson(key: string, value: unknown): void {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    // The in-memory copy above is enough.
  }
}

export function newId(): string {
  // randomUUID needs a secure context; phones testing over http://<lan-ip> lack it.
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export const COOLDOWNS_KEY = "mhpp:cooldowns";
export const MY_RACK_KEY = "mhpp:my-rack";

export function setCooldown(amenityId: string, until: number): void {
  const all = readJson<Record<string, number>>(COOLDOWNS_KEY, {});
  writeJson(COOLDOWNS_KEY, { ...all, [amenityId]: until });
}

export function cooldownMessage(until: number): string {
  const mins = Math.max(1, Math.ceil((until - Date.now()) / 60_000));
  return `You already updated this one. You can update it again in ${mins} min.`;
}
