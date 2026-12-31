import { Redis } from "@upstash/redis";

/** כל הנתונים נמחקים מעצמם אחרי 30 יום */
export const TTL = 30 * 24 * 60 * 60;

type Write = [key: string, value: unknown | null];

export interface Store {
  mget(keys: string[]): Promise<(string | null)[]>;
  /** כותב כמה מפתחות (null מוחק) ומקדם מונה, הכול בפעולה אחת */
  write(writes: Write[], bump?: string, ttl?: number): Promise<void>;
  /** כותב רק אם המפתח פנוי */
  claim(key: string, value: unknown, ttl?: number): Promise<boolean>;
  count(key: string, ttl: number): Promise<number>;
}

class Upstash implements Store {
  constructor(private r: Redis) {}
  async mget(keys: string[]) {
    return keys.length ? ((await this.r.mget(...keys)) as (string | null)[]) : [];
  }
  async write(writes: Write[], bump?: string, ttl = TTL) {
    const m = this.r.multi();
    for (const [k, v] of writes) v === null ? m.del(k) : m.set(k, JSON.stringify(v), { ex: ttl });
    if (bump) { m.incr(bump); m.expire(bump, TTL); }
    await m.exec();
  }
  async claim(key: string, value: unknown, ttl = TTL) {
    return (await this.r.set(key, JSON.stringify(value), { nx: true, ex: ttl })) === "OK";
  }
  async count(key: string, ttl: number) {
    const [n] = await this.r.multi().incr(key).expire(key, ttl, "NX").exec<[number, number]>();
    return Number(n);
  }
}

/** לפיתוח מקומי בלבד */
class Memory implements Store {
  private m = new Map<string, { v: string; x: number }>();
  private get(k: string) {
    const e = this.m.get(k);
    if (e && e.x < Date.now()) { this.m.delete(k); return null; }
    return e?.v ?? null;
  }
  async mget(keys: string[]) { return keys.map((k) => this.get(k)); }
  async write(writes: Write[], bump?: string, ttl = TTL) {
    for (const [k, v] of writes) v === null ? this.m.delete(k) : this.m.set(k, { v: JSON.stringify(v), x: Date.now() + ttl * 1000 });
    if (bump) await this.count(bump, TTL);
  }
  async claim(key: string, value: unknown, ttl = TTL) {
    if (this.get(key) !== null) return false;
    await this.write([[key, value]], undefined, ttl);
    return true;
  }
  async count(key: string, ttl: number) {
    const n = Number(this.get(key) ?? 0) + 1;
    this.m.set(key, { v: String(n), x: Date.now() + ttl * 1000 });
    return n;
  }
}

const g = globalThis as unknown as { __store?: Store };

export function store(): Store {
  if (g.__store) return g.__store;
  // Vercel מאפשר לתת קידומת לשמות, אז מחפשים לפי הסיומת
  const env = Object.keys(process.env).sort((x, y) => x.length - y.length);
  const key = env.find((k) => /(KV_REST_API|REDIS_REST)_URL$/.test(k) && process.env[k]);
  const url = key && process.env[key];
  const token = key && process.env[key.replace(/_URL$/, "_TOKEN")];
  if (url && token) return (g.__store = new Upstash(new Redis({ url, token, automaticDeserialization: false, enableTelemetry: false })));
  if (process.env.VERCEL) throw new ApiError(503, "עוד לא חובר מסד נתונים. ב-Vercel: Storage, ואז Upstash Redis.");
  return (g.__store = new Memory());
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
