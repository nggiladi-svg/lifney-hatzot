import { body, guard, route } from "@/lib/http";
import { ApiError, store } from "@/lib/store";
import { base, clean, K, token } from "@/lib/game";
import { ICONS } from "@/lib/icons";
import { LIM, MAX } from "@/lib/types";

type P = { code: string };
export const POST = route<P>(async (r, { code }) => {
  const name = clean((await body(r)).name, LIM.name);
  const b = await guard(r, () => base(code));
  if (!name) throw new ApiError(400, "איך קוראים לך?");
  if (b.players.some((p) => p?.name === name)) throw new ApiError(409, `כבר יש כאן ${name}. אפשר להוסיף אות או כינוי.`);
  const p = { name, tok: token(), ok: b.st.phase === "gather" };
  const free = ICONS.map((_, i) => i).filter((i) => !b.players.some((x, s) => x && (x.face ?? s) === i));
  const k = K(code);
  for (let s = 0; s < MAX; s++) {
    if (b.players[s] || !(await store().claim(k.p(s), { ...p, face: free[(s * 5) % free.length] }))) continue;
    await store().write([[k.seen(s), Date.now()]], k.ver);
    return { token: p.tok };
  }
  throw new ApiError(409, "השולחן מלא. עשרה זה הגג.");
});
