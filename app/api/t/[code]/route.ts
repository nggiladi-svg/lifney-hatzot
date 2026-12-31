import { creds, guard, route } from "@/lib/http";
import { store } from "@/lib/store";
import { base, K, online, view, who } from "@/lib/game";

type P = { code: string };
export const GET = route<P>(async (r, { code }) => {
  const c = creds(r);
  const b = await guard(r, () => base(code));
  const q = new URL(r.url).searchParams;
  const me = who(b, c);
  const now = Date.now();
  if (me.slot >= 0 && now - b.seen[me.slot] > 12_000) {
    await store().write([[K(code).seen(me.slot), now]], undefined, 3600);
    b.seen[me.slot] = now;
  }
  // חתימה: גרסת הנתונים + מי מחובר. אם כלום לא השתנה, התשובה קצרצרה.
  const on = b.players.map((p, s) => (p && online(b, s, now) ? 1 : 0)).join("");
  const demoTick = b.meta.demo && b.st.phase === "play" ? Math.floor(Math.min(now - b.st.at, 10_000) / 500) : "";
  const sig = `${b.ver}.${on}.${demoTick}`;
  if (q.get("v") === sig) return { same: true, now };
  return { ...(await view(code, b, c)), v: sig };
});
