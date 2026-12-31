import { body, creds, guard, route } from "@/lib/http";
import { ApiError, store } from "@/lib/store";
import { answerOf, base, buildScript, clean, fileKey, full, ID_RE, K, SCREENS, who } from "@/lib/game";
import { ICONS } from "@/lib/icons";
import { dropPhoto } from "@/lib/photos";
import { Draft, LIM, MAX, State } from "@/lib/types";

type P = { code: string };
const slot = (v: unknown, max = MAX) => { const n = Number(v); if (!Number.isInteger(n) || n < 0 || n >= max) throw new ApiError(400, "בקשה לא תקינה"); return n; };

export const POST = route<P>(async (r, { code }) => {
  const a = await body(r);
  const b = await guard(r, () => base(code));
  const me = who(b, creds(r));
  const k = K(code);
  const s = store();
  const { st } = b;
  const player = () => { if (!me.player?.ok) throw new ApiError(403, "צריך להצטרף קודם"); return me.slot; };
  const host = () => { if (!me.host) throw new ApiError(403, "רק מי שפתח את השולחן יכול"); };
  const quiz = () => { if (st.phase !== "gather") throw new ApiError(409, "המשחק כבר התחיל"); };

  switch (a.type) {
    case "answer": {
      const p = player(); quiz();
      const q = String(a.q);
      if (!Object.hasOwn(answerOf, q)) throw new ApiError(400, "בקשה לא תקינה");
      await s.write([[k.a(p, q), answerOf[q](a.v)]], k.ver);
      return { ok: true };
    }
    case "face": {
      const p = player();
      const v = slot(a.v, ICONS.length);
      if (b.players.some((x, i) => x && i !== p && (x.face ?? i) === v)) throw new ApiError(409, "האייקון הזה כבר נתפס");
      await s.write([[k.p(p), { ...me.player!, face: v }]], k.ver);
      return { ok: true };
    }
    case "thanks": {
      const p = player(); quiz();
      if (!st.locked) throw new ApiError(409, "עוד רגע, מחכים לכולם");
      const to = slot(a.to);
      if (to === p || !b.players[to]) throw new ApiError(400, "בקשה לא תקינה");
      await s.write([[k.thx(p, to), clean(a.v, LIM.thanks) || null]], k.ver);
      return { ok: true };
    }
    case "photos": {
      const p = player(); quiz();
      const list: Draft[] = (Array.isArray(a.list) ? a.list : []).slice(0, 3).flatMap((x) => (x && ID_RE.test(String(x.id)) ? [{ id: String(x.id), caption: clean(x.caption, LIM.caption) }] : []));
      const [old] = await s.mget([k.a(p, "photos")]);
      const gone = ((old ? JSON.parse(old) : []) as Draft[]).map((x) => x.id).filter((id) => !list.some((x) => x.id === id));
      await s.write([[k.a(p, "photos"), list.length ? list : null], ...gone.map((id) => [fileKey(id), null] as [string, null])], k.ver);
      return { ok: true };
    }
    case "vote": {
      const p = player();
      const cur = st.script[st.idx];
      if (st.phase !== "play" || !cur || !("open" in cur) || cur.open || a.run !== st.run || a.idx !== st.idx) throw new ApiError(409, "ההצבעה נסגרה");
      const v = slot(a.v);
      if (!b.players[v]?.ok || (cur.k === "photo" && (cur.s === p || v === p))) throw new ApiError(400, "בקשה לא תקינה");
      await s.write([[k.vote(st.run, cur.g, p), v]], k.ver);
      return { ok: true };
    }
    case "lock": {
      host(); quiz();
      await s.write([[k.st, { ...st, locked: a.v !== false } satisfies State]], k.ver);
      return { ok: true };
    }
    case "start": {
      host();
      if (st.phase === "play") return { ok: true };
      if (b.players.filter((p) => p?.ok).length < 2) throw new ApiError(409, "צריך לפחות שניים");
      const script = buildScript(b, await full(code, b));
      await s.write([[k.st, { ...st, phase: "play", locked: true, run: st.run + 1, idx: 0, at: Date.now(), script } satisfies State]], k.ver);
      return { ok: true };
    }
    case "go": {
      host();
      // לחיצה כפולה או שני שלטים במקביל: רק הראשונה נספרת
      if (st.phase !== "play" || a.run !== st.run || a.idx !== st.idx) return { ok: true, stale: true };
      const sc = st.script, cur = sc[st.idx];
      let i = st.idx;
      if (a.to === "next") i++;
      else if (a.to === "back") i--;
      else if (a.to === "skip") { while (i < sc.length - 1 && sc[i].g === cur.g) i++; }
      else if (a.to === "round") { while (i < sc.length - 1 && sc[i].r === cur.r) i++; }
      else throw new ApiError(400, "בקשה לא תקינה");
      const next: State = i < 0 ? { ...st, phase: "gather", idx: 0, at: Date.now() } : { ...st, idx: Math.min(i, sc.length - 1), at: Date.now() };
      if (next.phase === "play" && next.idx === st.idx) return { ok: true };
      await s.write([[k.st, next]], k.ver);
      return { ok: true };
    }
    case "approve": {
      host();
      const isP = a.kind === "p";
      const i = slot(a.i, isP ? MAX : SCREENS);
      const x = isP ? b.players[i] : b.screens[i];
      const key = isP ? k.p(i) : k.sc(i);
      if (x && !x.ok) await s.write([[key, a.v === false ? null : { ...x, ok: true }]], k.ver);
      return { ok: true };
    }
    case "kick": {
      host(); quiz();
      const i = slot(a.s);
      const f = await full(code, b);
      const ids = (f.ans[i].photos ?? []).map((p) => p.id);
      for (const id of ids) { const x = f.files.get(id); if (x && x.access !== "demo") await dropPhoto(x); }
      const others = [...Array(MAX).keys()];
      await s.write([
        [k.p(i), null], [k.seen(i), null],
        ...["words", "moment", "photos", "ach", "song", "wish", "done"].map((q) => [k.a(i, q), null] as [string, null]),
        ...others.flatMap((o) => [[k.thx(o, i), null], [k.thx(i, o), null]] as [string, null][]),
        ...ids.map((id) => [fileKey(id), null] as [string, null]),
      ], k.ver);
      return { ok: true };
    }
  }
  throw new ApiError(400, "בקשה לא תקינה");
});
