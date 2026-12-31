import { route } from "@/lib/http";
import { ApiError, store } from "@/lib/store";
import { albumKey, albumPeople, base, full, ID_RE } from "@/lib/game";
import type { Album } from "@/lib/types";

export const GET = route<{ id: string }>(async (_r, { id }) => {
  const [c] = ID_RE.test(id) ? await store().mget([albumKey(id)]) : [null];
  if (!c) throw new ApiError(404, "האלבום לא נמצא. אלבומים נמחקים אחרי 30 יום.");
  const code = JSON.parse(c) as string;
  const b = await base(code);
  if (b.meta.album !== id) throw new ApiError(404, "האלבום לא נמצא");
  return { at: b.meta.at, people: albumPeople(b, await full(code, b)) } satisfies Album;
});
