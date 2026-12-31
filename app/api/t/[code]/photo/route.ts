import { creds, guard, route } from "@/lib/http";
import { ApiError, store } from "@/lib/store";
import { base, fileKey, ID_RE, K, who } from "@/lib/game";
import { cleanJpeg, savePhoto, type FileRef } from "@/lib/photos";

export const maxDuration = 30;
type P = { code: string };
export const POST = route<P>(async (r, { code }) => {
  const id = new URL(r.url).searchParams.get("id") ?? "";
  const b = await guard(r, () => base(code));
  const me = who(b, creds(r));
  if (!me.player?.ok) throw new ApiError(403, "צריך להצטרף קודם");
  if (!ID_RE.test(id)) throw new ApiError(400, "בקשה לא תקינה");
  if (Number(r.headers.get("content-length") ?? 0) > 4_000_000) throw new ApiError(413, "התמונה גדולה מדי");
  const [exists] = await store().mget([fileKey(id)]);
  if (exists) {
    const f = JSON.parse(exists) as FileRef;
    if (f.code === code && f.slot === me.slot) return { ok: true };
    throw new ApiError(403, "אי אפשר");
  }
  if ((await store().count(`t:${code}:up:${me.slot}`, 86400)) > 60) throw new ApiError(429, "יותר מדי תמונות");
  const img = cleanJpeg(Buffer.from(await r.arrayBuffer()));
  if (!img || img.data.length > 4_000_000 || img.w > 1300 || img.h > 1300) throw new ApiError(415, "הקובץ הזה לא נראה כמו תמונה");
  const saved = await savePhoto(id, img.data);
  await store().write([[fileKey(id), { ...saved, w: img.w, h: img.h, code, slot: me.slot } satisfies FileRef]], K(code).ver);
  return { ok: true };
});
