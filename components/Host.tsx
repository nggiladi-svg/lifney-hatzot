"use client";
import { useEffect, useRef, useState } from "react";
import { getKeys, type Table } from "@/lib/client";
import type { View } from "@/lib/types";
import { Dot, Icon, Qr } from "./ui";

export function useHost(t: Table) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const lock = useRef(false);
  const run = async (d: Record<string, unknown>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setErr("");
    try { await t.act(d); } catch (e) { setErr((e as Error).message); setTimeout(() => setErr(""), 5000); }
    lock.current = false; setBusy(false);
  };
  const v = t.view;
  const go = (to: string) => v && run({ type: "go", to, run: v.run, idx: v.idx });
  return { busy, err, run, go };
}
type H = ReturnType<typeof useHost>;

export function Pending({ view, h }: { view: View; h: H }) {
  if (!view.pending?.length) return null;
  return <div className="pending">{view.pending.map((p) => (
    <div key={`${p.kind}${p.i}`}><span>{p.kind === "sc" ? "מסך טלוויזיה מבקש להתחבר" : <><bdi>{p.name}</bdi>: בקשה להצטרף</>}</span>
      <button className="btn sm" onClick={() => h.run({ type: "approve", kind: p.kind, i: p.i })}>לאשר</button>
      <button className="link" onClick={() => h.run({ type: "approve", kind: p.kind, i: p.i, v: false })}>לא</button></div>
  ))}</div>;
}

export function HostBar({ view, h }: { view: View; h: H }) {
  const s = view.stage;
  const last = view.idx >= view.total - 1;
  const label = !s ? "הלאה" : "open" in s && !s.open ? (s.k === "poll" ? "לסגור הצבעה" : "לגלות") : s.k === "thx" && s.notes.length < s.total ? "לפתוח פתק" : s.k === "count" ? (s.go ? "לאלבום" : "לספור עכשיו") : "הלאה";
  return (
    <div className="hostbar">
      <Pending view={view} h={h} />
      {h.err && <p className="err" role="alert">{h.err}</p>}
      <div className="hb">
        <button className="ghost" onClick={() => h.go("back")}>חזרה</button>
        {!last && <button className="ghost" onClick={() => h.go("skip")}>לדלג</button>}
        {!last && <button className="btn" onClick={() => h.go("next")}>{label}</button>}
      </div>
    </div>
  );
}

export function Roster({ view, h, edit }: { view: View; h?: H; edit?: boolean }) {
  return <ul className="roster">{view.players.map((p) => (
    <li key={p.s} className={`${p.done ? "done" : ""} ${p.on ? "" : "off"}`}><Dot s={p.s} face={p.face} /><strong><bdi>{p.name}</bdi></strong>
      <span>{!p.on && !p.done ? "לא על הקו" : p.uploading ? "תמונות בדרך" : p.done ? "סיימנו" : "באמצע"}</span>
      {edit && h && <button className="icon" aria-label={`להוציא את ${p.name}`} onClick={() => { if (confirm(`להוציא את ${p.name} מהשולחן? התשובות יימחקו.`)) h.run({ type: "kick", s: p.s }); }}><Icon n="x" /></button>}</li>
  ))}</ul>;
}

/** פאנל הניהול בטלפון */
export function HostPanel({ view, h }: { view: View; h: H }) {
  const [origin, setO] = useState("");
  useEffect(() => setO(location.origin), []);
  const url = `${origin}/t/${view.code}`;
  const n = view.players.length, left = view.players.filter((p) => !p.done).length;
  return (
    <section className="panel">
      <Pending view={view} h={h} />
      <div className="codebox"><Qr url={url} label={`הצטרפות לשולחן ${view.code}`} /><div><small>קוד השולחן</small><b className="code" dir="ltr">{view.code}</b><button className="btn sm line" onClick={() => share(url, "בואו לשולחן שלנו")}>לשלוח קישור</button></div></div>
      <Roster view={view} h={h} edit />
      {h.err && <p className="err" role="alert">{h.err}</p>}
      {!view.locked ? <>
        <button className="btn big" disabled={n < 2 || h.busy} onClick={() => h.run({ type: "lock" })}>כולם כאן</button>
        <p className="hint">{n < 2 ? "צריך לפחות שניים כדי להתחיל" : "אחרי הלחיצה נפתחת שאלת התודות, עם כל השמות"}</p>
      </> : <>
        <button className="btn big" disabled={n < 2 || h.busy} onClick={() => h.run({ type: "start" })}>מתחילים</button>
        <p className="hint">{left ? `עוד ${left} באמצע השאלון. אפשר להתחיל גם בלי לחכות.` : "כולם סיימו"}</p>
        {!!view.noThanks?.length && <p className="hint quiet">רק אצלך: עוד לא נכתבה תודה ל{view.noThanks.length > 1 ? "אנשים האלה: " : ""}{view.noThanks.length > 1 ? view.noThanks.join(", ") : view.noThanks[0]}</p>}
      </>}
      <details><summary>להציג על הטלוויזיה</summary><p>בדפדפן של הטלוויזיה או במחשב שמחובר אליה נכנסים אל <b dir="ltr">{origin.replace(/^https?:\/\//, "")}/tv</b>, מקלידים {view.code}, ומאשרים כאן בטלפון.</p></details>
    </section>
  );
}

export async function share(url: string, text: string) {
  try { if (navigator.share) { await navigator.share({ title: "לפני חצות", text, url }); return "shared"; } } catch { return ""; }
  try { await navigator.clipboard.writeText(url); alert("הקישור הועתק"); } catch { prompt("זה הקישור:", url); }
  return "copied";
}

export const hostLink = (code: string) => `${location.origin}/t/${code}#h=${getKeys(code).h ?? ""}`;
