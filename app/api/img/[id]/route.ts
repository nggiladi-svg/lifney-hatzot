import { route } from "@/lib/http";
import { ApiError, store } from "@/lib/store";
import { fileKey, ID_RE } from "@/lib/game";
import { loadPhoto, type FileRef } from "@/lib/photos";

/** המזהה אקראי וארוך, והוא נמסר לדפדפן רק אחרי שהתמונה עלתה על המסך */
export const GET = route<{ id: string }>(async (_r, { id }) => {
  if (!ID_RE.test(id)) throw new ApiError(404, "אין תמונה");
  const [x] = await store().mget([fileKey(id)]);
  if (!x) throw new ApiError(404, "אין תמונה");
  const f = JSON.parse(x) as FileRef;
  const h = { "Cache-Control": "private, max-age=604800, immutable" };
  if (f.access === "demo") return new Response(null, { status: 302, headers: { ...h, Location: f.url } });
  const data = await loadPhoto(f);
  if (!data) throw new ApiError(404, "אין תמונה");
  return new Response(data, { headers: { ...h, "Content-Type": "image/jpeg" } });
});
