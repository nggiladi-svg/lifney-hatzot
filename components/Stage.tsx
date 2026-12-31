"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SONG_OF, type AlbumPerson, type Name, type Photo, type Round, type Stage as S, type View } from "@/lib/types";
import { ask, quip } from "@/lib/funny";
import { ICONS } from "@/lib/icons";
import { Glass } from "./Face";
import { Buddy, Confetti, Dot, Polaroid, Qr, tilt, tint, TINTS } from "./ui";
import { Wall } from "./Wall";

type Props = { view: View; stage: S; tv: boolean; now: () => number; onVote?: (s: number) => void; shutter: () => void };
const NEXT: Partial<Record<Round, string>> = {
  poll: "עכשיו השולחן מצביע", photo: "עכשיו: של מי התמונה?", song: "עכשיו: של מי השיר?", deep: "עכשיו רגע בלי טלפונים", thx: "עכשיו, רגע של תודה", fate: "עכשיו התחזית ל-2027", wish: "עכשיו מה שבאמת רוצים", count: "עכשיו סופרים",
};
const img = (id: string) => `/api/img/${id}`;
const BG: Record<S["k"], string> = { cheers: "", who: "#cdeaf6", poll: "#fff", photo: "#fbd7e5", song: "#dccff5", deep: "#c9d6ee", thx: "#fff6ea", fate: "#e2efc1", wish: "#ffebb3", count: "#ffebb3", album: "#fff" };
const CHEER: Record<Round, string> = { who: "#cdeaf6", poll: "#ffcdb9", photo: "#cbd9f8", song: "#c9efe4", deep: "#dccff5", thx: "#f8c9dc", fate: "#ffebb3", wish: "#c5e8d5", count: "#f8c9cb", album: "#fff" };
const bgOf = (s: S) => (s.k === "cheers" ? CHEER[s.r] : (s.k === "photo" || s.k === "song") && s.open && s.s !== undefined ? tint(s.s) : BG[s.k]);
const faceOf = (v: View, s: number) => v.players.find((p) => p.s === s)?.face ?? s;
const names = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} ו${/^[א-ת]/.test(a[a.length - 1]) ? "" : "-"}${a[a.length - 1]}`);

export function Stage(p: Props) {
  const { stage: s, view, shutter } = p;
  const open = "open" in s ? s.open : false;
  const notes = s.k === "thx" ? s.notes.length : 0;
  const seen = useRef("");
  useEffect(() => {
    const id = `${view.run}:${view.idx}`;
    if (seen.current && seen.current !== id && open && s.k !== "poll") shutter();
    seen.current = id;
  }, [view.run, view.idx, open, notes, s.k, shutter]);
  return <div className={`stage ${p.tv ? "tv" : "phone"} s-${s.k} ${open ? "open" : ""}`} style={{ background: bgOf(s) }}><Inner {...p} /></div>;
}

function Inner({ stage: s, view, tv, now, onVote }: Props) {
  const fresh = now() - view.at < 9000;
  switch (s.k) {
    case "cheers": {
      const a = view.players.length ? view.players : [];
      const two = a.length > 1 ? [a[view.idx % a.length], a[(view.idx + 1) % a.length]] : [];
      return <div className="cheers" key={view.idx}><div className="clink">{two.map((p, i) => <span key={p.s} className={i ? "b" : "a"}><Buddy s={p.s} face={p.face} name={p.name} /><Glass /></span>)}</div><h1>לחיים!</h1><p className="cq">{quip("cheers", view.idx)}</p><p>{NEXT[s.r]}</p></div>;
    }

    case "who": return (
      <>
        <header><h2>מי כתב את זה?</h2><Count n={s.n} of={s.of} /></header>
        <div className="who">
          <ul className="words" key={s.n}>{s.words.map((w, i) => <li key={i} style={{ "--i": i } as CSSProperties}><bdi>{w}</bdi></li>)}</ul>
          {s.open && s.s !== undefined ? <Buddy key="o" s={s.s} face={faceOf(view, s.s)} name={s.name} n={s.n} cls="mystery show" /> : tv && <Buddy key="c" s={0} face={0} dark name="" n={s.n} cls="mystery" />}
        </div>
        <Foot {...{ s, view, tv, onVote }} yours="אלה המילים שלך. אפשר להצביע, רק כדי לבלבל." />
      </>
    );

    case "song": return (
      <>
        <header><h2>{SONG_OF[s.song.k]}</h2><Count n={s.n} of={s.of} /></header>
        <div className="song" key={s.n}>
          <div className="s-text"><p className={s.song.t.length > 30 ? "long" : ""}><bdi>{s.song.t}</bdi></p>
            {s.open ? (!tv || view.host) && <a className="listen" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(s.song.t)}`} target="_blank" rel="noopener noreferrer">לשמוע ביוטיוב</a> : <span className="ask2">של מי השיר?</span>}</div>
          {s.open && s.s !== undefined ? <Buddy key="o" s={s.s} face={faceOf(view, s.s)} name={s.name} n={s.n} cls="mystery show" /> : <Vinyl n={s.n} />}
        </div>
        <Foot {...{ s, view, tv, onVote }} yours="זה השיר שלך. אפשר להצביע, רק כדי לבלבל." />
      </>
    );

    case "poll": {
      const max = Math.max(0, ...Object.values(s.tally));
      const top = s.options.filter((o) => max && s.tally[o.s] === max);
      return (
        <>
          <header><h2 className="ask">{s.q}</h2></header>
          <ul className={`bars ${s.options.length > 6 ? "many" : ""}`}>
            {s.options.map((o) => {
              const n = s.tally[o.s] ?? 0;
              const win = s.open && top.some((t) => t.s === o.s);
              const row = <><span className="bn"><bdi>{o.name}</bdi></span><span className="track"><i style={{ width: `${(n / Math.max(1, s.voters)) * 100}%`, background: tint(o.s) }} /><Dot s={o.s} face={faceOf(view, o.s)} /></span><b>{n || ""}</b></>;
              return <li key={o.s} className={`${win ? "win" : ""} ${view.vote === o.s ? "mine" : ""}`}>{!tv && onVote && !s.open ? <button onClick={() => onVote(o.s)} aria-pressed={view.vote === o.s}>{row}</button> : <div>{row}</div>}</li>;
            })}
          </ul>
          <footer>{s.open ? <p className="verdict">{top.length ? <>השולחן החליט: <mark>{names(top.map((t) => t.name))}</mark></> : "השולחן שומר על זכות השתיקה"}</p> : <><Voted s={s} /><Quip t={quip("poll", s.i)} /></>}</footer>
        </>
      );
    }

    case "photo": {
      const slow = !s.open && fresh ? "slow" : undefined;
      const all: Photo[] = [...(s.photo ? [s.photo] : []), ...(s.open ? s.more ?? [] : [])];
      return (
        <>
          <header>{s.open ? <h2 className="name">{s.s !== undefined && <Dot s={s.s} face={faceOf(view, s.s)} />}<bdi>{s.name}</bdi></h2> : <h2>{s.photo ? "של מי התמונה?" : "של מי הרגע הזה?"}</h2>}<Count n={s.n} of={s.of} /></header>
          {all.length ? <Photos key={s.n} list={all} tv={tv} slow={slow} open={s.open} n={s.n} seed={s.n} />
            : s.moment ? <div className="ph-area one"><Polaroid key={s.n} cls="moment" text={s.moment} bg={s.tint} n={s.n} develop={slow} caption={s.open ? s.name : ""} /></div>
            : null}
          {s.open ? (
            <footer className="story">
              {s.ach && <p className="ach"><span>ההישג של השנה</span><strong><bdi>{s.ach}</bdi></strong></p>}
              <p className="tell"><bdi>{s.name}</bdi>, {ask("photo", s.n)}{!!s.right?.length && <em>ניחוש נכון: {names(s.right)}</em>}</p>
            </footer>
          ) : <Foot {...{ s, view, tv, onVote }} yours="ששש, זו שלך" />}
        </>
      );
    }

    case "deep": return (
      <>
        <header><h2>רגע בלי טלפונים</h2><Count n={s.n} of={s.of} /></header>
        <div className="deep" key={s.n}><p className="dq">{s.q}</p><p className="ds">{s.small}</p></div>
        <footer className="starter"><Dot s={s.s} face={faceOf(view, s.s)} /><p><b>{s.yours ? "הפעם מתחילים איתך" : <>מתחילים עם <bdi>{s.name}</bdi></>}</b><span>ואז כל מי שרוצה</span></p></footer>
      </>
    );

    case "fate": return (
      <>
        <header><h2>התחזית הרשמית ל-2027</h2><span className="of">מבוססת על כלום</span></header>
        <div className="fate" key={s.n}><Buddy s={s.s} face={faceOf(view, s.s)} name={s.name} n={s.n} cls="show" /><div><small>{ICONS[faceOf(view, s.s)]?.[0]}: {ICONS[faceOf(view, s.s)]?.[1]}</small><p><bdi>{s.text}</bdi></p></div></div>
        <footer><p className="voted">{s.n} מתוך {s.of}</p></footer>
      </>
    );

    case "thx": {
      const cur = s.notes[s.notes.length - 1];
      return (
        <>
          <header><h2><bdi>{s.name}</bdi>, תודה על…</h2></header>
          <div className="note-area">{cur ? <blockquote key={s.notes.length}><p className={cur.text.length > 70 ? "long" : ""}><bdi>{cur.text}</bdi></p><cite><bdi>{cur.from}</bdi></cite></blockquote> : <p className="hush" key="h">{s.total === 1 ? "מחכה כאן פתק אחד" : `מחכים כאן ${s.total} פתקים`}</p>}</div>
          <footer><ul className="minis" aria-label={`${s.notes.length} מתוך ${s.total}`}>{Array.from({ length: s.total }, (_, i) => <li key={i} className={i < s.notes.length ? "on" : ""} style={{ "--tilt": `${tilt(i) * 2}deg` } as CSSProperties} />)}</ul></footer>
        </>
      );
    }

    case "wish": return (
      <>
        <header><h2>קפסולת 2027</h2>{s.of > 1 && <Count n={s.n} of={s.of} />}</header>
        <ul className={`wishes w${s.items.length}`} key={s.n}>{s.items.map((w, i) => <li key={i} style={{ "--i": i } as CSSProperties}><p><bdi>{w.text}</bdi></p><b><Dot s={w.s} face={faceOf(view, w.s)} /><bdi>{w.name}</bdi></b></li>)}</ul>
      </>
    );

    case "count": return <Countdown key={`${view.idx}`} go={s.go} at={view.at} now={now} crowd={view.players} />;
    case "album": return <AlbumStage id={s.id} people={s.people} tv={tv} />;
  }
}

const Count = ({ n, of }: { n: number; of: number }) => <span className="of">{n} מתוך {of}</span>;
const Vinyl = ({ n }: { n: number }) => <svg className="vinyl" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#2b2622" />{[43, 37, 31, 25].map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth=".8" />)}<path d="M50 4a46 46 0 0 1 34 15L63 41a18 18 0 0 0-13-7zM50 96a46 46 0 0 1-34-15l21-22a18 18 0 0 0 13 7z" fill="#fff" fillOpacity=".09" /><circle cx="50" cy="50" r="17" fill={tint(n)} /><path d="M41 44h18M44 56h12" stroke="#2b2622" strokeWidth="1.6" strokeLinecap="round" /><circle cx="50" cy="50" r="2.4" fill="#fff" /></svg>;
const Quip = ({ t }: { t: string }) => <p className="quip">{t}</p>;
const Voted = ({ s }: { s: { voted: number; voters: number } }) => <p className="voted">{s.voted === 0 ? "מצביעים מהטלפון" : s.voted >= s.voters ? "כולם הצביעו" : <>הצביעו {s.voted} מתוך {s.voters}</>}</p>;

function Foot({ s, view, tv, onVote, yours }: { s: Extract<S, { k: "who" | "photo" | "song" }>; view: View; tv: boolean; onVote?: (s: number) => void; yours: string }) {
  if (s.open) return <footer>{s.k !== "photo" && <p className="tell"><bdi>{s.name}</bdi>, {ask(s.k, s.n)}</p>}{"right" in s && <p className="voted">{s.right?.length ? `ניחוש נכון: ${names(s.right)}` : "אף ניחוש נכון. כל הכבוד על המסתורין."}</p>}</footer>;
  const mute = s.k === "photo" && s.yours;
  return (
    <footer>
      {!tv && s.yours && <p className="shh">{yours}</p>}
      {!tv && onVote && !mute && <Options view={view} list={s.options} vote={view.vote} onVote={onVote} />}
      <Voted s={s} />
      {!s.yours && <Quip t={quip(s.k === "photo" && !s.photo ? "moment" : s.k, s.n - 1)} />}
    </footer>
  );
}

const Options = ({ view, list, vote, onVote }: { view: View; list: Name[]; vote?: number | null; onVote: (s: number) => void }) => (
  <div className="options">{list.map((o) => <button key={o.s} aria-pressed={vote === o.s} onClick={() => onVote(o.s)}><Dot s={o.s} face={faceOf(view, o.s)} /><bdi>{o.name}</bdi></button>)}</div>
);

/** בוחר את הסידור שבו התמונות הכי גדולות: שורה, או אחת גדולה ולידה השאר */
function arrange(ars: number[], W: number, H: number) {
  const fw = 2, fh = 5, gap = 2.4, n = ars.length;
  const sum = ars.reduce((a, b) => a + b, 0);
  const hr = Math.min(H - fh, (W - n * fw - (n - 1) * gap) / sum);
  const row = { col: false, h: ars.map(() => hr), area: hr * hr * sum };
  if (n < 3) return row;
  const inv = ars.slice(1).reduce((a, r) => a + 1 / r, 0), k = n - 1;
  // גובה העמודה: w*inv + k*fh + (k-1)*gap = h + fh
  const extra = (k - 1) * fh + (k - 1) * gap;
  const h = Math.min(H - fh, (W - 2 * fw - gap + extra / inv) / (ars[0] + 1 / inv));
  const w = (h - extra) / inv;
  const area = h * h * ars[0] + w * w * inv;
  return hr < 17 && w > 9 && area > row.area * 0.8 ? { col: true, h: [h, ...ars.slice(1).map((r) => w / r)], area } : row;
}

function Photos({ list, tv, slow, open, n, seed }: { list: Photo[]; tv: boolean; slow?: "slow"; open: boolean; n: number; seed: number }) {
  const ars = list.map((p) => p.w / p.h);
  const a = arrange(ars, 90, open ? 35 : 38);
  const pol = (p: Photo, i: number) => (
    <Polaroid key={p.id} src={img(p.id)} ar={ars[i]} caption={p.caption} n={seed + i} develop={i ? "fast" : slow} wait={i ? 0.5 + i * 0.9 : 0} style={tv ? ({ "--h": `${a.h[i]}em` } as CSSProperties) : undefined} />
  );
  return <div className={`ph-area ${list.length === 1 ? "one" : ""}`} data-n={n}>{pol(list[0], 0)}{a.col && tv ? <div className="ph-col">{list.slice(1).map((p, i) => pol(p, i + 1))}</div> : list.slice(1).map((p, i) => pol(p, i + 1))}</div>;
}

function useTick(ms: number) { const [, t] = useState(0); useEffect(() => { const i = setInterval(() => t((x) => x + 1), ms); return () => clearInterval(i); }, [ms]); }

function Countdown({ go, at, now, crowd }: { crowd: View["players"]; go: boolean; at: number; now: () => number }) {
  useTick(100);
  const t = now();
  const mid = new Date(at); mid.setHours(24, 0, 0, 0);
  const toMid = mid.getTime() - t;
  const live = !go && toMid < 3600_000;
  const end = go ? at + 10_600 : live ? mid.getTime() : Infinity;
  const left = Math.ceil((end - t) / 1000);
  const all = <div className="crowd">{crowd.map((p) => <Buddy key={p.s} s={p.s} face={p.face} />)}</div>;
  if (left <= 0) return <div className="newyear"><h1>2027</h1><p>שנה טובה!</p>{all}{t - end < 14_000 && <Confetti />}</div>;
  if (left <= 10) return <div className="count" key={left} style={{ background: TINTS[left % TINTS.length] }}><b>{left}</b></div>;
  if (live) return <div className="clock"><p>עד חצות</p><b dir="ltr">{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</b><p className="sub">הספירה תתחיל לבד</p>{all}</div>;
  return <div className="clock"><h1>מוכנים?</h1><p className="sub">כוס ביד, וסופרים מעשר</p>{all}</div>;
}

function AlbumStage({ id, people, tv }: { id: string; people: AlbumPerson[]; tv: boolean }) {
  const url = typeof location === "undefined" ? "" : `${location.origin}/album/${id}`;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!tv || !box.current) return;
    // גלילה איטית הלוך וחזור
    let raf = 0, y = 0, d = 1, last = performance.now(), hold = last + 5000;
    const step = (t: number) => {
      const e = box.current; if (!e) return;
      const m = e.scrollHeight - e.clientHeight;
      if (t > hold && m > 4) { y += d * (t - last) * 0.045 * (innerHeight / 1080); if (y >= m) { y = m; d = -1; hold = t + 5000; } if (y <= 0 && d < 0) { y = 0; d = 1; hold = t + 5000; } e.scrollTop = y; }
      last = t; raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [tv]);
  return tv ? (
    <div className="al-tv"><aside><h2>הפילם של 2026</h2><Qr url={url} label="קישור לאלבום" /><p>האלבום אצלכם בטלפון</p></aside><div className="al-scroll" ref={box}><Wall people={people} /></div></div>
  ) : (
    <div className="al-ph"><h2>הפילם של 2026</h2><a className="btn" href={`/album/${id}`}>לפתוח את האלבום</a><Wall people={people} /></div>
  );
}
