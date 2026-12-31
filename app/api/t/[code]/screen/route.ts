import { creds, guard, route } from "@/lib/http";
import { ApiError, store } from "@/lib/store";
import { base, K, SCREENS, token, who } from "@/lib/game";

type P = { code: string };
export const POST = route<P>(async (r, { code }) => {
  const b = await guard(r, () => base(code));
  const k = K(code);
  const sc = { tok: token(), ok: who(b, creds(r)).host };
  for (let i = 0; i < SCREENS; i++) {
    if (b.screens[i] || !(await store().claim(k.sc(i), sc))) continue;
    await store().write([], k.ver);
    return { token: sc.tok };
  }
  // מסכים ישנים שלא אושרו מפנים את מקומם
  const i = b.screens.findIndex((s) => s && !s.ok);
  if (i < 0) throw new ApiError(409, "כבר מחוברים ארבעה מסכים.");
  await store().write([[k.sc(i), sc]], k.ver);
  return { token: sc.tok };
});
