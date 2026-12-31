import { NextResponse } from "next/server";
import { ApiError, store } from "./store";
import type { Creds } from "./game";

export const creds = (r: Request): Creds => ({ p: r.headers.get("x-p") ?? undefined, h: r.headers.get("x-h") ?? undefined, s: r.headers.get("x-s") ?? undefined });

export function route<C>(fn: (r: Request, c: C) => Promise<Response | object>) {
  return async (r: Request, ctx: { params: Promise<C> }) => {
    try {
      const out = await fn(r, await ctx.params);
      return out instanceof Response ? out : NextResponse.json(out, { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status, headers: { "Cache-Control": "no-store" } });
      console.error(e);
      return NextResponse.json({ error: "משהו נתקע אצלנו. מנסים שוב." }, { status: 500 });
    }
  };
}

export async function body(r: Request): Promise<Record<string, unknown>> {
  const t = await r.text();
  if (t.length > 20_000) throw new ApiError(413, "ארוך מדי");
  try { const j = JSON.parse(t || "{}"); return j && typeof j === "object" ? j : {}; } catch { throw new ApiError(400, "בקשה לא תקינה"); }
}

const ip = (r: Request) => (r.headers.get("x-real-ip") || r.headers.get("x-forwarded-for") || "local").split(",")[0].trim();

/** מגביל ניסיונות מאותה רשת, כדי שלא יהיה אפשר לנחש קודים */
export async function limit(r: Request, what: string, max: number, seconds: number) {
  if ((await store().count(`rl:${what}:${ip(r)}`, seconds)) > max) throw new ApiError(429, "יותר מדי ניסיונות. לנסות שוב בעוד כמה דקות.");
}

/** ניחוש קוד שגוי נספר, קוד נכון לא */
export async function guard<T>(r: Request, fn: () => Promise<T>): Promise<T> {
  const key = `rl:miss:${ip(r)}`;
  const [n] = await store().mget([key]);
  if (Number(n ?? 0) >= 25) throw new ApiError(429, "יותר מדי קודים שגויים. לנסות שוב בעוד עשר דקות.");
  try { return await fn(); } catch (e) {
    if (e instanceof ApiError && e.status === 404) await store().count(key, 600);
    throw e;
  }
}
