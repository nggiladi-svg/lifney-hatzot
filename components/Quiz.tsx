"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Fail, local, post, type Table } from "@/lib/client";
import { usePhotos, type Item } from "@/lib/upload";
import { LIM, SONGS, type View } from "@/lib/types";
import { ICONS } from "@/lib/icons";
import { Face } from "./Face";
import { Buddy, Icon, tilt } from "./ui";

type D = { picked: boolean; step: number; words: string[]; moment: string; useMoment: boolean; ach: string; song: string; songK: number; wish: string; thanks: Record<string, string>; thx: boolean };
const blank: D = { picked: false, step: 0, words: ["", "", ""], moment: "", useMoment: false, ach: "", song: "", songK: 0, wish: "", thanks: {}, thx: false };
const THX = 4, WISH = 5, DONE = 6;

export function Quiz({ t, view }: { t: Table; view: View & { you: NonNullable<View["you"]> } }) {
  const code = view.code, own = view.own;
  const key = `lh:draft2:${code}:${view.you.s}`;
  const photos = usePhotos(code, own);
  const [d, setD] = useState<D | null>(null);
  const box = useRef(new Map<string, Record<string, unknown>>());
  const busy = useRef(false);
  const [unsent, setUnsent] = useState(0);

  useEffect(() => {
    if (d || !own) return;
    let s: Partial<D> = {};
    try { s = JSON.parse(local.get(key) ?? "{}"); } catch { /* */ }
    setD({ ...blank, words: [0, 1, 2].map((i) => own.words?.[i] ?? ""), moment: own.moment ?? "", useMoment: !!own.moment, ach: own.ach ?? "", song: own.song?.t ?? "", songK: own.song?.k ?? 0, wish: own.wish ?? "", thanks: own.thanks, step: own.done ? DONE : 0, thx: own.done, picked: own.done, ...s });
  }, [own, d, key]);

  const put = useCallback((p: Partial<D>) => setD((x) => { const n = { ...x!, ...p }; local.set(key, JSON.stringify(n)); return n; }), [key]);

  // תיבת דואר יוצא: כל תשובה נשלחת שוב עד שהיא מגיעה
  const flush = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    while (box.current.size) {
      const [k, m] = box.current.entries().next().value!;
      try { await post(`/api/t/${code}/act`, m, code); if (box.current.get(k) === m) box.current.delete(k); }
      catch (e) { const st = (e as Fail).status; if (st >= 400 && st < 500) { if (box.current.get(k) === m) box.current.delete(k); } else break; }
    }
    busy.current = false;
    setUnsent(box.current.size);
  }, [code]);
  useEffect(() => { const i = setInterval(() => { if (box.current.size) flush(); }, 2500); return () => clearInterval(i); }, [flush]);
  const send = (k: string, m: Record<string, unknown>) => { box.current.set(k, m); setUnsent(box.current.size); flush(); };
  const ans = (q: string, v: unknown) => send(q, { type: "answer", q, v });
  const thank = (to: number, v: string) => send(`x${to}`, { type: "thanks", to, v });

  if (!d) return <main className="ph-page center"><p className="hint">רגע…</p></main>;

  const go = (step: number) => { put({ step }); scrollTo(0, 0); };
  const finish = () => { ans("done", true); go(DONE); };
  const others = view.players.filter((p) => p.s !== view.you.s);
  const step = d.step;

  const saveStep = () => {
    if (step === 0) ans("words", d.words);
    if (step === 1) ans("moment", d.useMoment ? d.moment : "");
    if (step === 2) ans("ach", d.ach);
    if (step === 3) ans("song", { k: d.songK, t: d.song });
    if (step === THX && view.locked) others.forEach((o) => { const v = d.thanks[o.s]; if (v !== undefined && v !== (own?.thanks[o.s] ?? "")) thank(o.s, v); });
    if (step === WISH) ans("wish", d.wish);
  };
  const next = () => {
    saveStep();
    if (step === THX) { put({ thx: true }); return d.wish || own?.done ? finish() : go(WISH); }
    if (step === WISH) return d.thx ? finish() : go(THX);
    if (own?.done) return go(DONE);
    go(step + 1);
  };

  if (!d.picked) return <IconPick t={t} view={view} label={own?.done ? "סיימתי" : "זה האייקון שלי"} done={() => { put({ picked: true }); scrollTo(0, 0); }} />;
  if (step === DONE) return <Finished {...{ pick: () => put({ picked: false }), d, view, photos: photos.items, unsent, go, retry: photos.retry, others }} />;

  const waiting = step === THX && !view.locked;
  return (
    <main className={`ph-page quiz q${step}`}>
      <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={6} aria-valuenow={step + 1}>{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      <div className="q-body" key={step}>
        {step === 0 && <>
          <h1>2026 שלי בשלוש מילים</h1>
          {[0, 1, 2].map((i) => <input key={i} className="wordin" value={d.words[i]} maxLength={LIM.word} enterKeyHint="next" placeholder={["מילה", "ועוד אחת", "ואחרונה"][i]} aria-label={`מילה ${i + 1}`} autoComplete="off"
            onChange={(e) => put({ words: d.words.map((w, j) => (j === i ? e.target.value : w)) })} onBlur={() => ans("words", d.words)}
            onKeyDown={(e) => { if (e.key === "Enter") { const n = e.currentTarget.nextElementSibling; if (n instanceof HTMLInputElement) n.focus(); else e.currentTarget.blur(); } }} />)}
          <p className="hint">הראשונות שעולות לראש הן בדרך כלל הנכונות.</p>
        </>}
        {step === 1 && <PhotoStep d={d} put={put} ph={photos} blur={() => ans("moment", d.useMoment ? d.moment : "")} />}
        {step === 2 && <>
          <h1>ההישג שלי השנה</h1>
          <p className="lead">גדול או קטן. גם מגירה שסודרה נחשבת.</p>
          <Area v={d.ach} max={LIM.ach} label="ההישג שלי השנה" set={(ach) => put({ ach })} blur={() => ans("ach", d.ach)} />
        </>}
        {step === 3 && <>
          <h1>השיר שלי ל-2026</h1>
          <div className="chips" role="radiogroup" aria-label="איזה שיר">{SONGS.map((x, i) => <button key={x} role="radio" aria-checked={d.songK === i} onClick={() => { put({ songK: i }); if (d.song.trim()) ans("song", { k: i, t: d.song }); }}>{x}</button>)}</div>
          <input className="wordin songin" value={d.song} maxLength={LIM.song} enterKeyHint="done" placeholder="שם השיר, ושל מי" aria-label="שם השיר" autoComplete="off" onChange={(e) => put({ song: e.target.value })} onBlur={() => ans("song", { k: d.songK, t: d.song })} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
          <p className="hint">בלי בושה. השולחן ינחש של מי השיר.</p>
        </>}
        {waiting && <>
          <h1>עוד רגע: תודות</h1>
          <p className="lead">השאלה הזאת נפתחת כשכולם מסביב לשולחן. בינתיים יש עוד אחת.</p>
          {d.wish && <p className="hint">הכול שמור. זה ייפתח כאן לבד.</p>}
        </>}
        {step === THX && view.locked && <>
          <h1>תודה קטנה לכל אחד</h1>
          <p className="lead">משהו אחד, ספציפי. אפשר גם לדלג על מי שרוצים.</p>
          {others.map((o) => <label className="thx" key={o.s}><span><bdi>{o.name}</bdi>, תודה על…</span>
            <Area v={d.thanks[o.s] ?? ""} max={LIM.thanks} rows={2} label={`${o.name}, תודה על`} set={(v) => put({ thanks: { ...d.thanks, [o.s]: v } })} blur={() => thank(o.s, d.thanks[o.s] ?? "")} /></label>)}
        </>}
        {step === WISH && <>
          <h1>דבר אחד שהייתי רוצה שיקרה לי ב-2027</h1>
          <Area v={d.wish} max={LIM.wish} label="דבר אחד שהייתי רוצה שיקרה לי ב-2027" set={(wish) => put({ wish })} blur={() => ans("wish", d.wish)} />
        </>}
      </div>
      <nav className="q-nav">
        {step > 0 && <button className="ghost" onClick={() => { saveStep(); go(step - 1); }}>חזרה</button>}
        {waiting ? <button className="btn" disabled={!!d.wish} onClick={() => go(WISH)}>{d.wish ? "מחכים לכולם" : "לשאלה האחרונה"}</button>
          : <button className="btn" onClick={next}>{own?.done || (step === WISH && d.thx) || (step === THX && d.wish) ? "לשלוח" : empty(step, d, photos.items) ? "לדלג" : "הלאה"}</button>}
      </nav>
    </main>
  );
}

const empty = (s: number, d: D, it: Item[]) => (s === 0 ? !d.words.some((w) => w.trim()) : s === 1 ? !(d.useMoment ? d.moment.trim() : it.length) : s === 2 ? !d.ach.trim() : s === 3 ? !d.song.trim() : s === THX ? !Object.values(d.thanks).some((x) => x.trim()) : !d.wish.trim());

function Area({ v, set, blur, max, label, rows = 3 }: { v: string; set: (v: string) => void; blur: () => void; max: number; label: string; rows?: number }) {
  return <div className="area"><textarea value={v} rows={rows} maxLength={max} aria-label={label} onChange={(e) => set(e.target.value)} onBlur={blur} />{v.length > max - 25 && <small>{max - v.length}</small>}</div>;
}

const ST: Record<Item["state"], string> = { prep: "מכינים", up: "עולה", ok: "עלתה", err: "לא עלתה", lost: "לא נקלטה" };

function PhotoStep({ d, put, ph, blur }: { d: D; put: (p: Partial<D>) => void; ph: ReturnType<typeof usePhotos>; blur: () => void }) {
  const inp = useRef<HTMLInputElement>(null);
  const rep = useRef<string | undefined>(undefined);
  const [many, setMany] = useState(false);
  const pick = (id?: string) => { rep.current = id; inp.current!.multiple = !id; inp.current!.click(); };
  const { items } = ph;
  if (d.useMoment) return <>
    <h1>רגע אחד מ-2026</h1>
    <p className="lead">משפט או שניים. זה יקבל פולארויד משלו.</p>
    <Area v={d.moment} max={LIM.moment} label="רגע אחד מ-2026" set={(moment) => put({ moment })} blur={blur} />
    <button className="link" onClick={() => put({ useMoment: false })}>בעצם, להעלות תמונה</button>
  </>;
  return <>
    <h1>ההיילייטס שלי מ-2026</h1>
    {!items.length && <p className="lead">עד שלוש תמונות מהגלריה. אפשר לבחור את כולן יחד.</p>}
    <input ref={inp} type="file" accept="image/*,.heic,.heif" multiple hidden data-testid="files" onChange={(e) => {
      const f = [...(e.target.files ?? [])]; e.target.value = "";
      setMany(!rep.current && f.length > 3 - items.length);
      ph.add(f, rep.current);
    }} />
    {items.length > 1 && <p className="lead">הראשונה היא זו שכולם ינחשו.</p>}
    <ul className="picks">{items.map((p, i) => (
      <li key={p.id}>
        <figure className="pol" style={{ "--tilt": `${tilt(i) * 0.5}deg` } as React.CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className={`film ${p.src ? "go" : "empty"}`}>{p.src && <img src={p.src} alt={`תמונה ${i + 1}`} />}</div>
          <input value={p.caption} maxLength={LIM.caption} placeholder="כיתוב, אם רוצים" aria-label={`כיתוב לתמונה ${i + 1}`} onChange={(e) => ph.caption(p.id, e.target.value)} />
        </figure>
        <div className="tools">
          <span className={`st ${p.state}`} role="status">{p.state === "ok" && <Icon n="check" />}{ST[p.state]}</span>
          {p.state === "err" && <button className="btn sm" onClick={() => ph.retry(p.id)}>לנסות שוב</button>}
          {p.state === "lost" && <button className="btn sm" onClick={() => pick(p.id)}>לבחור שוב</button>}
          <span className="gap" />
          {i > 0 && <button className="icon" aria-label="להקדים" onClick={() => ph.move(p.id, -1)}><Icon n="up" /></button>}
          {i < items.length - 1 && <button className="icon" aria-label="לאחר" onClick={() => ph.move(p.id, 1)}><Icon n="down" /></button>}
          <button className="icon" aria-label="להחליף" onClick={() => pick(p.id)}><Icon n="swap" /></button>
          <button className="icon" aria-label="למחוק" onClick={() => { setMany(false); ph.remove(p.id); }}><Icon n="x" /></button>
        </div>
      </li>
    ))}</ul>
    {many && <p className="hint">שלוש זה הגג, אז לקחנו את הראשונות.</p>}
    {items.length < 3 && <button className={`drop ${items.length ? "small" : ""}`} onClick={() => pick()}><Icon n="plus" />{items.length ? "עוד תמונה" : "לבחור תמונות"}</button>}
    {!items.length ? <button className="link" onClick={() => put({ useMoment: true })}>בלי תמונה, אספר במילים</button> : <p className="hint">אפשר להמשיך, ההעלאה רצה ברקע.</p>}
  </>;
}

type You = View & { you: NonNullable<View["you"]> };
function useIcon(t: Table, view: You) {
  const [face, set] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const mine = view.players.find((p) => p.s === view.you.s)?.face ?? view.you.s;
  const taken = new Set(view.players.filter((p) => p.s !== view.you.s).map((p) => p.face));
  const pick = (v: number) => { set(v); setErr(""); t.act({ type: "face", v }).catch((e: Fail) => { set(null); setErr(e.status === 409 ? "האייקון הזה נתפס הרגע. יש עוד יפים." : "לא נשמר. לנסות שוב?"); }); };
  return { cur: face ?? mine, taken, pick, err };
}

function IconPick({ t, view, done, label }: { t: Table; view: You; done: () => void; label: string }) {
  const { cur, taken, pick, err } = useIcon(t, view);
  return <main className="ph-page quiz pick">
    <h1>איזה אייקון זה הערב?</h1>
    <div className="p-now"><Buddy key={cur} s={view.you.s} face={cur} name={view.you.name} cls="show" /><p key={`t${cur}`}><b>{ICONS[cur][0]}</b><span>{ICONS[cur][1]}</span></p></div>
    <div className="faces" role="radiogroup" aria-label="אייקונים">{ICONS.map(([name], v) => <button key={v} role="radio" aria-checked={v === cur} aria-label={taken.has(v) ? `${name}, תפוס` : name} disabled={taken.has(v)} onClick={() => pick(v)}><Face n={v} /></button>)}</div>
    {err && <p className="err" role="alert">{err}</p>}
    <nav className="q-nav"><button className="btn" onClick={done}>{label}</button></nav>
  </main>;
}

function FacePick({ view, open }: { view: You; open: () => void }) {
  const cur = view.players.find((p) => p.s === view.you.s)?.face ?? view.you.s;
  return <button className="facepick" onClick={open}><Buddy s={view.you.s} face={cur} cls="show" /><span><b>{ICONS[cur][0]}</b><em>להחליף אייקון</em></span></button>;
}

function Finished({ pick, d, view, photos, unsent, go, retry, others }: { pick: () => void; d: D; view: View & { you: NonNullable<View["you"]> }; photos: Item[]; unsent: number; go: (s: number) => void; retry: (id: string) => void; others: View["players"] }) {
  const up = photos.filter((p) => p.state === "up" || p.state === "prep").length, bad = photos.filter((p) => p.state === "err" || p.state === "lost");
  const rows: [string, string][] = [
    ["שלוש מילים", d.words.filter(Boolean).join(", ")],
    ["היילייטס", d.useMoment ? d.moment : photos.length ? `${photos.length === 1 ? "תמונה אחת" : `${photos.length} תמונות`}` : ""],
    ["ההישג", d.ach], ["השיר", d.song], ["תודות", `${others.filter((o) => d.thanks[o.s]?.trim()).length} מתוך ${others.length}`], ["ב-2027", d.wish],
  ];
  return (
    <main className="ph-page quiz fin">
      <FacePick view={view} open={() => pick()} />
      <h1>זהו, הכול אצלנו</h1>
      <p className={`status ${bad.length ? "bad" : up || unsent ? "" : "good"}`} role="status">{bad.length ? "יש תמונה שלא עלתה" : up ? `עוד ${up === 1 ? "תמונה אחת" : `${up} תמונות`} בדרך. לא לסגור את הדף.` : unsent ? "שומרים…" : <><Icon n="check" />נשמר. אפשר להניח את הטלפון עד שמתחילים.</>}</p>
      {bad.map((p) => <button key={p.id} className="btn" onClick={() => (p.state === "err" ? retry(p.id) : go(1))}>{p.state === "err" ? "לנסות שוב" : "לבחור שוב"}</button>)}
      <ul className="sum">{rows.map(([k, v], i) => <li key={k}><button onClick={() => go(i)}><small>{k}</small><span><bdi>{v || "ריק"}</bdi></span><em>לשנות</em></button></li>)}</ul>
    </main>
  );
}
