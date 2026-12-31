import { randomBytes, randomInt } from "node:crypto";
import { ApiError, store } from "./store";
import type { FileRef } from "./photos";
import { DEEP, FATES } from "./funny";
import { AlbumPerson, Draft, LIM, MAX, Name, Own, Photo, POLLS, Pub, Round, Song, SONGS, Stage, State, Step, View } from "./types";

export type Meta = { host: string; album: string; demo: boolean; at: number };
export type Player = { name: string; tok: string; ok: boolean; bot?: boolean; face?: number };
export type Screen = { tok: string; ok: boolean };
export type Creds = { p?: string; h?: string; s?: string };

export const SCREENS = 4;
const SLOTS = [...Array(MAX).keys()];
const SCR = [...Array(SCREENS).keys()];
export const K = (code: string) => {
  const t = `t:${code}:`;
  return {
    meta: `${t}meta`, st: `${t}st`, ver: `${t}ver`,
    p: (s: number) => `${t}p:${s}`, sc: (i: number) => `${t}sc:${i}`, seen: (s: number) => `${t}seen:${s}`,
    a: (s: number, q: string) => `${t}a:${s}:${q}`, thx: (from: number, to: number) => `${t}x:${from}:${to}`,
    vote: (run: number, g: string, s: number) => `${t}v:${run}:${g}:${s}`,
  };
};
export const fileKey = (id: string) => `f:${id}`;
export const albumKey = (id: string) => `al:${id}`;
export const token = (n = 24) => randomBytes(n).toString("base64url");
export const ID_RE = /^[A-Za-z0-9_-]{22,40}$/;

const parse = <T,>(s: string | null | undefined): T | null => (s ? (JSON.parse(s) as T) : null);
const QS = ["words", "moment", "photos", "ach", "song", "wish", "done"] as const;

/** ניקוי טקסט: בלי תווי בקרה ובלי תווי כיוון נסתרים, עם אורך מוגבל */
export function clean(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  const t = v.slice(0, 2000).normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim();
  return [...t].slice(0, max).join("");
}

type Ans = { words?: string[]; moment?: string; photos?: Draft[]; ach?: string; song?: Song; wish?: string; done?: boolean };
type Base = { ver: string; meta: Meta; st: State; players: (Player | null)[]; screens: (Screen | null)[]; seen: number[] };
type Full = { ans: Ans[]; thx: (string | null)[][]; files: Map<string, FileRef>; votes: (number | null)[] };

export async function base(code: string): Promise<Base> {
  if (!/^\d{4}$/.test(code)) throw new ApiError(404, "אין שולחן כזה");
  const k = K(code);
  const r = await store().mget([k.ver, k.meta, k.st, ...SLOTS.map(k.p), ...SCR.map(k.sc), ...SLOTS.map(k.seen)]);
  const meta = parse<Meta>(r[1]), st = parse<State>(r[2]);
  if (!meta || !st) throw new ApiError(404, "אין שולחן כזה. לבדוק שוב את הקוד?");
  return {
    ver: r[0] ?? "0", meta, st,
    players: r.slice(3, 3 + MAX).map((x) => parse<Player>(x)),
    screens: r.slice(3 + MAX, 3 + MAX + SCREENS).map((x) => parse<Screen>(x)),
    seen: r.slice(3 + MAX + SCREENS).map((x) => Number(x ?? 0)),
  };
}

async function readFull(code: string, b: Base): Promise<Full> {
  const k = K(code);
  const cur = b.st.phase === "play" ? b.st.script[b.st.idx] : null;
  const g = cur?.g ?? "-";
  const keys = [
    ...SLOTS.flatMap((s) => QS.map((q) => k.a(s, q))),
    ...SLOTS.flatMap((s) => SLOTS.map((t) => k.thx(s, t))),
    ...SLOTS.map((s) => k.vote(b.st.run, g, s)),
  ];
  const r = await store().mget(keys);
  const ans = SLOTS.map((s) => {
    const o: Record<string, unknown> = {};
    QS.forEach((q, i) => { const v = parse(r[s * QS.length + i]); if (v !== null) o[q] = v; });
    return o as Ans;
  });
  const off = MAX * QS.length;
  const thx = SLOTS.map((s) => SLOTS.map((t) => parse<string>(r[off + s * MAX + t])));
  const votes = SLOTS.map((s) => parse<number>(r[off + MAX * MAX + s]));
  const ids = ans.flatMap((a) => a.photos?.map((p) => p.id) ?? []);
  const fr = await store().mget(ids.map(fileKey));
  const files = new Map<string, FileRef>();
  ids.forEach((id, i) => { const f = parse<FileRef>(fr[i]); if (f) files.set(id, f); });
  return { ans, thx, files, votes };
}

const g = globalThis as unknown as { __snap?: Map<string, { ver: string; full: Full }> };
const cache = (g.__snap ??= new Map());

export async function full(code: string, b: Base): Promise<Full> {
  const id = `${code}:${b.meta.at}`;
  const c = cache.get(id);
  if (c?.ver === b.ver) return c.full;
  const f = await readFull(code, b);
  cache.delete(id);
  cache.set(id, { ver: b.ver, full: f });
  if (cache.size > 40) cache.delete(cache.keys().next().value!);
  return f;
}

export function who(b: Base, c: Creds) {
  const slot = c.p ? b.players.findIndex((p) => p && !p.bot && p.tok === c.p) : -1;
  const sc = c.s ? b.screens.find((s) => s?.tok === c.s) : null;
  return { slot, player: slot >= 0 ? b.players[slot]! : null, host: !!c.h && c.h === b.meta.host, screen: sc ?? null };
}

const photosOf = (f: Full, s: number): Photo[] =>
  (f.ans[s].photos ?? []).flatMap((p) => { const x = f.files.get(p.id); return x ? [{ id: p.id, w: x.w, h: x.h, caption: p.caption }] : []; });

export function shuffle<T>(a: T[]): T[] {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) { const j = randomInt(i + 1); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}

export function buildScript(b: Base, f: Full): Step[] {
  const act = SLOTS.filter((s) => b.players[s]?.ok);
  const out: Step[] = [];
  const cheers = (r: Round) => { if (out.length) out.push({ k: "cheers", g: `c-${r}`, r }); };

  const w = shuffle(act.filter((s) => f.ans[s].words?.length));
  w.forEach((s, i) => { for (const open of [false, true]) out.push({ k: "who", g: `w${s}`, r: "who", s, n: i + 1, of: w.length, open }); });

  cheers("poll");
  POLLS.forEach((_, i) => { for (const open of [false, true]) out.push({ k: "poll", g: `q${i}`, r: "poll", i, open }); });

  const ph = shuffle(act.filter((s) => photosOf(f, s).length || f.ans[s].moment || f.ans[s].ach));
  if (ph.length) cheers("photo");
  ph.forEach((s, i) => {
    const id = photosOf(f, s)[0]?.id;
    const solo = !id && !f.ans[s].moment;
    for (const open of solo ? [true] : [false, true]) out.push({ k: "photo", g: `f${s}`, r: "photo", s, n: i + 1, of: ph.length, open, id, solo });
  });

  const so = shuffle(act.filter((s) => f.ans[s].song));
  if (so.length) cheers("song");
  so.forEach((s, i) => { for (const open of [false, true]) out.push({ k: "song", g: `m${s}`, r: "song", s, n: i + 1, of: so.length, open }); });

  const de = shuffle(act).slice(0, 3), dq = shuffle(DEEP.map((_, i) => i));
  cheers("deep");
  de.forEach((s, i) => out.push({ k: "deep", g: `e${i}`, r: "deep", s, i: dq[i], n: i + 1, of: de.length }));

  const tx = shuffle(act.filter((s) => act.some((o) => f.thx[o][s])));
  if (tx.length) cheers("thx");
  tx.forEach((s) => {
    const from = shuffle(act.filter((o) => f.thx[o][s]));
    for (let n = 0; n <= from.length; n++) out.push({ k: "thx", g: `t${s}`, r: "thx", s, from, n });
  });

  const fa = shuffle(act), pool = shuffle(FATES.map((_, i) => i));
  cheers("fate");
  fa.forEach((s, i) => out.push({ k: "fate", g: `d${s}`, r: "fate", s, f: pool[i], n: i + 1, of: fa.length }));

  const wi = shuffle(act.filter((s) => f.ans[s].wish));
  if (wi.length) cheers("wish");
  const pages = Math.ceil(wi.length / 4);
  const per = Math.ceil(wi.length / (pages || 1));
  for (let i = 0; i < pages; i++) out.push({ k: "wish", g: `s${i}`, r: "wish", s: wi.slice(i * per, (i + 1) * per), n: i + 1, of: pages });

  cheers("count");
  out.push({ k: "count", g: "n", r: "count", go: false }, { k: "count", g: "n", r: "count", go: true }, { k: "album", g: "al", r: "album" });
  return out;
}

export function albumPeople(b: Base, f: Full): AlbumPerson[] {
  return SLOTS.filter((s) => b.players[s]?.ok).map((s) => {
    const a = f.ans[s];
    const photos = photosOf(f, s);
    const fate = b.st.script.find((x) => x.k === "fate" && x.s === s);
    return {
      name: b.players[s]!.name, tint: s, face: b.players[s]!.face ?? s, fate: fate?.k === "fate" ? FATES[fate.f] : undefined, words: a.words, moment: a.moment, photos, ach: a.ach, song: a.song, wish: a.wish,
      thanks: SLOTS.flatMap((o) => (f.thx[o][s] && b.players[o]?.ok ? [{ from: b.players[o]!.name, text: f.thx[o][s]! }] : [])),
    };
  }).filter((p) => p.photos.length || p.words || p.moment || p.ach || p.song || p.wish || p.thanks.length);
}

/** בחזרה הגנרלית השחקנים המדומים מצביעים לבד, אחד אחרי השני */
function botVotes(b: Base, votes: (number | null)[], cur: Step, act: number[], now: number) {
  if (!b.meta.demo) return votes;
  return votes.map((v, s) => {
    if (!b.players[s]?.bot || (!("open" in cur))) return v;
    if (cur.k === "photo" && cur.s === s) return null;
    if (!cur.open && now - b.st.at < 1500 + ((s * 5) % 6) * 1100) return null;
    const opts = cur.k === "photo" ? act.filter((x) => x !== s) : act;
    const h = [...`${b.st.run}${cur.g}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, s * 97 + 7);
    if ("s" in cur && h % 3 === 0) return cur.s;
    return opts[(h >>> 3) % opts.length];
  });
}

export const online = (b: Base, s: number, now: number) => !!b.players[s]?.bot || now - b.seen[s] < 35_000;

export async function view(code: string, b: Base, c: Creds): Promise<View> {
  const now = Date.now();
  const me = who(b, c);
  const f = await full(code, b);
  const { st } = b;
  const act = SLOTS.filter((s) => b.players[s]?.ok);
  const nm = (s: number) => b.players[s]?.name ?? "";
  const inside = me.host || !!me.player?.ok || !!me.screen?.ok;

  const players: Pub[] = act.map((s) => ({
    s, name: nm(s), on: online(b, s, now), bot: !!b.players[s]!.bot, face: b.players[s]!.face ?? s, done: !!f.ans[s].done,
    uploading: (f.ans[s].photos ?? []).filter((p) => !f.files.has(p.id)).length,
  }));

  let stage: Stage | null = null;
  let vote: number | null | undefined;
  const cur = st.phase === "play" ? st.script[st.idx] : null;
  if (cur && inside) {
    const votes = botVotes(b, f.votes, cur, act, now);
    const all: Name[] = act.map((s) => ({ s, name: nm(s) }));
    const can = act.filter((s) => !(cur.k === "photo" && cur.s === s));
    const voted = can.filter((s) => votes[s] !== null).length;
    const voters = Math.max(voted, can.filter((s) => votes[s] !== null || online(b, s, now)).length);
    if (me.slot >= 0) vote = f.votes[me.slot];
    const right = (s: number) => can.filter((x) => x !== s && votes[x] === s).map(nm);
    switch (cur.k) {
      case "cheers": stage = { k: "cheers", r: cur.r }; break;
      case "who":
        stage = { k: "who", n: cur.n, of: cur.of, open: cur.open, words: f.ans[cur.s].words ?? [], options: all, voted, voters, yours: me.slot === cur.s,
          ...(cur.open && { s: cur.s, name: nm(cur.s), right: right(cur.s) }) };
        break;
      case "song":
        if (f.ans[cur.s].song) stage = { k: "song", n: cur.n, of: cur.of, open: cur.open, song: f.ans[cur.s].song!, options: all, voted, voters, yours: me.slot === cur.s,
          ...(cur.open && { s: cur.s, name: nm(cur.s), right: right(cur.s) }) };
        break;
      case "poll": {
        const tally: Record<number, number> = {};
        for (const s of can) { const v = votes[s]; if (v !== null) tally[v] = (tally[v] ?? 0) + 1; }
        stage = { k: "poll", i: cur.i, open: cur.open, q: POLLS[cur.i], options: all, tally, voted, voters };
        break;
      }
      case "photo": {
        const ph = photosOf(f, cur.s);
        const first = ph.find((p) => p.id === cur.id);
        const yours = me.slot === cur.s;
        stage = { k: "photo", n: cur.n, of: cur.of, open: cur.open, solo: !!cur.solo, options: all.filter((o) => o.s !== me.slot), voted, voters, yours, tint: cur.n,
          photo: first && { ...first, caption: cur.open ? first.caption : "" },
          moment: first ? undefined : f.ans[cur.s].moment,
          ...(cur.open && { s: cur.s, name: nm(cur.s), more: ph.filter((p) => p !== first), ach: f.ans[cur.s].ach, right: right(cur.s) }) };
        break;
      }
      case "thx":
        stage = { k: "thx", s: cur.s, name: nm(cur.s), total: cur.from.length, yours: me.slot === cur.s,
          notes: cur.from.slice(0, cur.n).flatMap((o) => (f.thx[o][cur.s] ? [{ from: nm(o), text: f.thx[o][cur.s]! }] : [])) };
        break;
      case "deep": stage = { k: "deep", s: cur.s, name: nm(cur.s), q: DEEP[cur.i][0], small: DEEP[cur.i][1], n: cur.n, of: cur.of, yours: me.slot === cur.s }; break;
      case "fate": stage = { k: "fate", s: cur.s, name: nm(cur.s), text: FATES[cur.f], n: cur.n, of: cur.of, yours: me.slot === cur.s }; break;
      case "wish": stage = { k: "wish", n: cur.n, of: cur.of, items: cur.s.flatMap((s) => (f.ans[s].wish ? [{ s, name: nm(s), text: f.ans[s].wish! }] : [])) }; break;
      case "count": stage = { k: "count", go: cur.go }; break;
      case "album": stage = { k: "album", id: b.meta.album, people: albumPeople(b, f) }; break;
    }
  }

  let own: Own | undefined;
  if (me.player?.ok && st.phase === "gather") {
    const a = f.ans[me.slot];
    own = { ...a, done: !!a.done, photos: a.photos?.map((p) => ({ ...p, ready: f.files.has(p.id) })),
      thanks: Object.fromEntries(SLOTS.flatMap((t) => (f.thx[me.slot][t] ? [[t, f.thx[me.slot][t]!]] : []))) };
  }

  return {
    v: b.ver, now, code, demo: b.meta.demo, phase: st.phase, locked: st.locked, run: st.run, idx: st.idx, at: st.at, total: st.script.length,
    players: inside ? players : [], stage,
    you: me.player ? { s: me.slot, name: me.player.name, ok: me.player.ok } : null,
    host: me.host, screen: me.screen ? (me.screen.ok ? "ok" : "wait") : null, own, vote,
    ...(me.host && {
      pending: [
        ...SLOTS.filter((s) => b.players[s] && !b.players[s]!.ok).map((s) => ({ kind: "p" as const, i: s, name: nm(s) })),
        ...SCR.filter((i) => b.screens[i] && !b.screens[i]!.ok).map((i) => ({ kind: "sc" as const, i, name: "" })),
      ],
      ...(st.phase === "gather" && st.locked && { noThanks: act.filter((s) => !act.some((o) => f.thx[o][s])).map(nm) }),
    }),
  };
}

export const answerOf: Record<string, (v: unknown) => unknown> = {
  words: (v) => { const w = Array.isArray(v) ? v.slice(0, 3).map((x) => clean(x, LIM.word)).filter(Boolean) : []; return w.length ? w : null; },
  moment: (v) => clean(v, LIM.moment) || null,
  ach: (v) => clean(v, LIM.ach) || null,
  song: (v) => {
    const x = (v ?? {}) as { k?: unknown; t?: unknown }, t = clean(x.t, LIM.song), k = Number(x.k);
    return t ? { k: Number.isInteger(k) && SONGS[k] ? k : 0, t } : null;
  },
  wish: (v) => clean(v, LIM.wish) || null,
  done: (v) => (v ? true : null),
};
