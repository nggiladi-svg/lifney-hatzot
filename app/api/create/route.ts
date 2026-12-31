import { randomInt } from "node:crypto";
import { body, limit, route } from "@/lib/http";
import { ApiError, store } from "@/lib/store";
import { albumKey, fileKey, K, Meta, token } from "@/lib/game";
import { BOTS } from "@/lib/demo";
import type { State } from "@/lib/types";

export const POST = route(async (r) => {
  await limit(r, "new", 40, 3600);
  const demo = (await body(r)).demo === true;
  const meta: Meta = { host: token(), album: token(27), demo, at: Date.now() };
  const st: State = { phase: "gather", locked: demo, run: 0, idx: 0, at: Date.now(), script: [] };
  for (let i = 0; i < 40; i++) {
    const code = String(randomInt(1000, 10000));
    const k = K(code);
    if (!(await store().claim(k.meta, meta))) continue;
    const w: [string, unknown][] = [[albumKey(meta.album), code]];
    if (demo) BOTS.forEach((b, s) => {
      w.push([k.p(s), { name: b.name, tok: token(), ok: true, bot: true, face: b.face }], [k.a(s, "song"), b.song], [k.a(s, "words"), b.words], [k.a(s, "ach"), b.ach], [k.a(s, "wish"), b.wish], [k.a(s, "done"), true]);
      if (b.moment) w.push([k.a(s, "moment"), b.moment]);
      if (b.photos) {
        const list = b.photos.map(([file, pw, ph, caption]) => {
          const id = token(18);
          w.push([fileKey(id), { url: `/demo/${file}.jpg`, access: "demo", w: pw, h: ph, code, slot: s }]);
          return { id, caption };
        });
        w.push([k.a(s, "photos"), list]);
      }
      for (const [to, text] of Object.entries(b.thanks)) w.push([k.thx(s, Number(to)), text]);
    });
    w.push([k.st, st]);
    await store().write(w, k.ver);
    return { code, host: meta.host };
  }
  throw new ApiError(503, "כל השולחנות תפוסים כרגע. לנסות שוב.");
});
